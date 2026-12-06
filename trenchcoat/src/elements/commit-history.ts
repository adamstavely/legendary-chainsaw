import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { lucide } from "./internal/icons";
import { copyText, formatDate, initials } from "./internal/util";
import { commitHistoryCss } from "./internal/commit-history-css";

/*
 * <tc-commit-history> – the commits on a branch, newest first, under date headings (Today, Yesterday, then dates). A row
 * is the subject (its body opens below), the author's initials and name, when it was made, the checks (passed, failed,
 * running – a mark and a word), refs such as tags and remote branches, and the short hash with a copy button. A merge
 * commit folds the commits it brought in under "Merged N commits from <branch>".
 *   · pick two commits with their checkboxes, then Compare: tc-compare { from, to }, oldest first
 *   · a row's subject fires tc-open { sha }, cancelable; Load more at the end fires tc-load-more and shows it's loading
 *   · the list is a grid: one tab stop, ↑ ↓ between rows, ← → between a row's controls, Home End
 *   · times are relative to `now`, or to the element's own clock, refreshed every minute
 *   · narrow, the author's name drops and their initials stay
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-commit-history branch="main" .commits=${[{ sha: "4f2c9e1…", subject: "Fix the export", author: "Ada Byrne", time: 1767000000000 }]}></tc-commit-history>
 */

export type CommitChecks = "passed" | "failed" | "running" | "none";
export type CommitItem = {
  /** The full hash */
  sha: string;
  /** The first line of the message */
  subject: string;
  /** The rest of the message */
  body?: string;
  /** Who made it */
  author: string;
  /** When it was made: epoch ms or an ISO string */
  time: number | string;
  /** How its checks went */
  checks?: CommitChecks;
  /** Tags and branches that point at it: "v2.4.0", "origin/main", "HEAD" */
  refs?: string[];
  /** A merge commit: the branch it merged and the commits that came in with it */
  merge?: { branch: string; commits: CommitItem[] };
};
export type CommitHistoryLabels = Record<Exclude<CommitChecks, "none">, string> & {
  today: string;
  yesterday: string;
  merged: string;
  compare: string;
  compareIdle: string;
  compareHint: string;
  copy: string;
  copied: string;
  body: string;
  select: string;
  loadMore: string;
  loading: string;
  empty: string;
  keys: string;
};

/** Details of the events */
export type CommitSelectedChange = { selected: string[] };
export type CommitExpandedChange = { expanded: string[] };
export type CommitCompare = { from: string; to: string };
export type CommitOpen = { sha: string; commit: CommitItem };
export type CommitCopy = { sha: string };
export type CommitLoadMore = { after: string | undefined };

/** The words used when the page gives none. `merged` takes {count} and {branch}; `compare` takes {from} and {to} */
export const defaultCommitHistoryLabels: CommitHistoryLabels = {
  passed: "Checks passed",
  failed: "Checks failed",
  running: "Checks running",
  today: "Today",
  yesterday: "Yesterday",
  merged: "Merged {count} commits from {branch}",
  compare: "Compare {from}…{to}",
  compareIdle: "Compare",
  compareHint: "Pick two commits to compare",
  copy: "Copy hash",
  copied: "Copied {sha}",
  body: "Show message",
  select: "Select for comparing",
  loadMore: "Load more",
  loading: "Loading…",
  empty: "No commits yet",
  keys: "Up and down arrows move between commits, left and right between a commit's controls.",
};

/* Icons: Lucide (ISC, lucide.dev) */
const commitIcon = svg`<circle cx="12" cy="12" r="3"></circle><line x1="3" x2="9" y1="12" y2="12"></line><line x1="15" x2="21" y1="12" y2="12"></line>`;
const mergeIcon = svg`<circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M6 21V9a9 9 0 0 0 9 9"></path>`;
const copyIcon = svg`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>`;
const chevron = svg`<path d="m9 18 6-6-6-6"></path>`;
const textIcon = svg`<path d="M17 6.1H3"></path><path d="M21 12.1H3"></path><path d="M15.1 18H3"></path>`;
const CHECK_ICON: Record<Exclude<CommitChecks, "none">, ReturnType<typeof svg>> = {
  passed: svg`<path d="M20 6 9 17l-5-5"></path>`,
  failed: svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`,
  running: svg`<circle cx="12" cy="12" r="9" stroke-dasharray="4 3"></circle>`,
};

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const toMs = (v: number | string) => (typeof v === "number" ? v : Date.parse(v));
const short = (sha: string) => sha.slice(0, 7);
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (all, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : all));
/** The local day a time falls on, as a number that sorts and compares */
const dayKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
};
let uidCount = 0;

type Row =
  | { type: "commit"; commit: CommitItem; nested: boolean }
  | { type: "merge"; commit: CommitItem }
  | { type: "day"; label: string; key: number };

/**
 * The commits on a branch, newest first and grouped by day, with checks, refs, copyable hashes, merges that fold, picking two to compare, and Load more.
 * @tag tc-commit-history
 * @fires tc-selected-change - A commit was picked or unpicked for comparing ({ selected }: CommitSelectedChange); cancelable – prevented, `selected` stays as it was
 * @fires tc-expanded-change - A merge opened or closed ({ expanded }: CommitExpandedChange); cancelable – prevented, `expanded` stays as it was
 * @fires tc-compare - Compare was pressed with two commits picked ({ from, to }: CommitCompare)
 * @fires tc-open - A commit's subject was pressed ({ sha, commit }: CommitOpen); cancelable
 * @fires tc-copy - A hash was copied ({ sha }: CommitCopy); cancelable – prevented, nothing is copied
 * @fires tc-load-more - Load more was pressed ({ after }: CommitLoadMore); cancelable – prevented, `loading` isn't set
 */
export class TcCommitHistory extends TcElement {
  static override ui = "cmth";

  /** The heading; empty draws no header */
  @property() accessor heading = "Commits";
  /** One line under the heading; by default the branch */
  @property() accessor description: string | undefined = undefined;
  /** The branch the commits are on */
  @property() accessor branch = "";
  /** The commits, newest first */
  @property({ attribute: false }) accessor commits: CommitItem[] = [];
  /** The hashes picked for comparing, at most two. Changed by the checkboxes unless a tc-selected-change listener calls preventDefault() */
  @property({ attribute: false }) accessor selected: string[] = [];
  /** The merge commits whose commits are shown. Changed by their toggles unless a tc-expanded-change listener calls preventDefault() */
  @property({ attribute: false }) accessor expanded: string[] = [];
  /** Shows Load more at the end */
  @property({ type: Boolean, attribute: "has-more" }) accessor hasMore = false;
  /** More commits are on the way; set by Load more unless prevented – clear it when they arrive */
  @property({ type: Boolean, reflect: true }) accessor loading = false;
  /** Offers the checkboxes and Compare */
  @property({ type: Boolean }) accessor comparable = true;
  /** Rename any of the words, over the defaults */
  @property({ attribute: false }) accessor labels: Partial<CommitHistoryLabels> = {};
  /** The time now, epoch ms; by default the element's own clock */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** The language for times and dates, e.g. "en-GB"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** Drops the tray and card */
  @property({ type: Boolean, reflect: true }) accessor bare = false;

  @state() private accessor clock = 0;
  @state() private accessor openBodies: string[] = [];
  @state() private accessor activeRow = "";
  @state() private accessor activeCol = 0;
  @state() private accessor announce = "";
  private timer = 0;
  private uid = `tc-cmth-${++uidCount}`;

  override connectedCallback() {
    super.connectedCallback();
    this.tick();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.timer);
    this.timer = 0;
  }
  private tick() {
    clearInterval(this.timer);
    this.timer = 0;
    if (this.now !== undefined) return;
    this.readClock();
    this.timer = window.setInterval(this.readClock, MIN);
  }
  private readClock = () => (this.clock = Date.now());

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("now") && this.isConnected) this.tick();
    const keys = this.rows.filter((r) => r.type !== "day").map((r) => this.rowKey(r));
    if (!keys.includes(this.activeRow)) {
      this.activeRow = keys[0] ?? "";
      this.activeCol = 0;
    }
  }

  /* ---------- The model ---------- */

  private word<K extends keyof CommitHistoryLabels>(key: K) {
    return this.labels[key] ?? defaultCommitHistoryLabels[key];
  }
  private get time() {
    return this.now ?? this.clock;
  }
  /** Every commit, merged ones included, by hash */
  private get all() {
    const map = new Map<string, CommitItem>();
    const add = (c: CommitItem) => {
      map.set(c.sha, c);
      c.merge?.commits.forEach(add);
    };
    this.commits.forEach(add);
    return map;
  }
  private dayLabel(ms: number) {
    const now = this.time;
    const key = dayKey(ms);
    if (key === dayKey(now)) return this.word("today");
    if (key === dayKey(now - DAY)) return this.word("yesterday");
    const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
    return formatDate(ms, this.locale, sameYear ? { weekday: "short", month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" });
  }
  private ago(ms: number) {
    const diff = Math.max(0, this.time - ms);
    const rtf = new Intl.RelativeTimeFormat(this.locale, { numeric: "auto", style: "short" });
    if (diff < MIN) return rtf.format(0, "second");
    if (diff < 60 * MIN) return rtf.format(-Math.floor(diff / MIN), "minute");
    if (diff < DAY) return rtf.format(-Math.floor(diff / (60 * MIN)), "hour");
    if (diff < 7 * DAY) return rtf.format(-Math.floor(diff / DAY), "day");
    return formatDate(ms, this.locale, { month: "short", day: "numeric" });
  }
  /** The rows in order: day headings, commits, merge toggles and, when open, the commits they brought in */
  private get rows(): Row[] {
    const rows: Row[] = [];
    let day = -1;
    for (const c of this.commits) {
      const ms = toMs(c.time);
      const key = Number.isFinite(ms) ? dayKey(ms) : 0;
      if (key !== day) {
        day = key;
        rows.push({ type: "day", label: Number.isFinite(ms) ? this.dayLabel(ms) : "–", key });
      }
      rows.push({ type: "commit", commit: c, nested: false });
      if (c.merge?.commits.length) {
        rows.push({ type: "merge", commit: c });
        if (this.expanded.includes(c.sha)) for (const m of c.merge.commits) rows.push({ type: "commit", commit: m, nested: true });
      }
    }
    return rows;
  }
  private rowKey(r: Row) {
    return r.type === "day" ? `day:${r.key}` : r.type === "merge" ? `merge:${r.commit.sha}` : `c:${r.commit.sha}`;
  }
  /** The controls in a row, as ← → meet them */
  private cols(r: Row) {
    if (r.type === "merge") return ["toggle"];
    if (r.type !== "commit") return [];
    return [...(this.comparable ? ["select"] : []), "open", ...(r.commit.body ? ["body"] : []), "copy"];
  }

  /* ---------- Acting ---------- */

  private toggleSelect(sha: string) {
    const has = this.selected.includes(sha);
    // A third pick replaces the older of the two
    const selected = has ? this.selected.filter((s) => s !== sha) : [...this.selected, sha].slice(-2);
    if (!this.emit<CommitSelectedChange>("tc-selected-change", { selected }, { cancelable: true })) {
      this.requestUpdate();
      return;
    }
    this.selected = selected;
  }
  private toggleMerge(sha: string) {
    const expanded = this.expanded.includes(sha) ? this.expanded.filter((s) => s !== sha) : [...this.expanded, sha];
    if (!this.emit<CommitExpandedChange>("tc-expanded-change", { expanded }, { cancelable: true })) return;
    this.expanded = expanded;
  }
  private toggleBody(sha: string) {
    this.openBodies = this.openBodies.includes(sha) ? this.openBodies.filter((s) => s !== sha) : [...this.openBodies, sha];
  }
  private compare() {
    const [a, b] = this.selected.map((s) => this.all.get(s)).filter((c): c is CommitItem => !!c);
    if (!a || !b) return;
    const [from, to] = toMs(a.time) <= toMs(b.time) ? [a, b] : [b, a];
    this.emit<CommitCompare>("tc-compare", { from: from.sha, to: to.sha });
    this.announce = fill(this.word("compare"), { from: short(from.sha), to: short(to.sha) });
  }
  private async copy(sha: string) {
    if (!this.emit<CommitCopy>("tc-copy", { sha }, { cancelable: true })) return;
    await copyText(sha);
    this.announce = fill(this.word("copied"), { sha: short(sha) });
  }
  private loadMore() {
    if (this.loading) return;
    const last = this.commits[this.commits.length - 1];
    if (!this.emit<CommitLoadMore>("tc-load-more", { after: last?.sha }, { cancelable: true })) return;
    this.loading = true;
    this.announce = this.word("loading");
  }

  private onGridKey = (e: KeyboardEvent) => {
    const rows = this.rows.filter((r) => r.type !== "day");
    const i = rows.findIndex((r) => this.rowKey(r) === this.activeRow);
    if (i < 0) return;
    let row = i;
    let col = this.activeCol;
    if (e.key === "ArrowDown") row = Math.min(rows.length - 1, i + 1);
    else if (e.key === "ArrowUp") row = Math.max(0, i - 1);
    else if (e.key === "ArrowRight") col = Math.min(this.cols(rows[i]).length - 1, col + 1);
    else if (e.key === "ArrowLeft") col = Math.max(0, col - 1);
    else if (e.key === "Home") {
      if (e.ctrlKey || e.metaKey) row = 0;
      col = 0;
    } else if (e.key === "End") {
      if (e.ctrlKey || e.metaKey) row = rows.length - 1;
      col = this.cols(rows[row]).length - 1;
    } else return;
    e.preventDefault();
    this.moveTo(this.rowKey(rows[row]), Math.min(col, Math.max(0, this.cols(rows[row]).length - 1)));
  };
  private moveTo(key: string, col: number) {
    this.activeRow = key;
    this.activeCol = col;
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-row="${CSS.escape(key)}"] [data-col="${col}"]`)?.focus());
  }
  /** The tab index of a row's control: one tab stop for the whole grid */
  private tab(key: string, col: number) {
    return key === this.activeRow && col === this.activeCol ? 0 : -1;
  }

  /* ---------- Rendering ---------- */

  private renderCommit(c: CommitItem, nested: boolean) {
    const key = `c:${c.sha}`;
    const cols = this.cols({ type: "commit", commit: c, nested });
    const col = (name: string) => cols.indexOf(name);
    const ms = toMs(c.time);
    const picked = this.selected.includes(c.sha);
    const bodyOpen = this.openBodies.includes(c.sha);
    const bodyId = `${this.uid}-b-${c.sha}`;
    const focus = (name: string) => () => {
      this.activeRow = key;
      this.activeCol = col(name);
    };
    const checks = c.checks && c.checks !== "none" ? c.checks : undefined;
    return html`<div class="ui-cmth__row" role="row" data-row=${key} data-sha=${c.sha} ?data-nested=${nested} ?data-picked=${picked}>
      ${this.comparable
        ? html`<div class="ui-cmth__cell ui-cmth__pick" role="gridcell">
            <input
              type="checkbox"
              class="ui-cmth__select"
              data-col=${col("select")}
              tabindex=${this.tab(key, col("select"))}
              .checked=${live(picked)}
              aria-label=${`${this.word("select")}: ${c.subject}`}
              @change=${() => this.toggleSelect(c.sha)}
              @focus=${focus("select")}
            />
          </div>`
        : nothing}
      <div class="ui-cmth__cell ui-cmth__main" role="gridcell">
        <span class="ui-cmth__avatar" aria-hidden="true">${initials(c.author)}</span>
        <div class="ui-cmth__text">
          <div class="ui-cmth__line">
            <button
              type="button"
              class="ui-cmth__subject"
              data-col=${col("open")}
              tabindex=${this.tab(key, col("open"))}
              @click=${() => this.emit<CommitOpen>("tc-open", { sha: c.sha, commit: c }, { cancelable: true })}
              @focus=${focus("open")}
            >
              ${c.subject}
            </button>
            ${c.refs?.map((r) => html`<span class="ui-cmth__ref">${r}</span>`)}
          </div>
          <div class="ui-cmth__meta">
            <span class="ui-cmth__author">${c.author}</span>
            ${Number.isFinite(ms) ? html`<span class="ui-cmth__time"><span class="tc-sr-only">, </span>${this.ago(ms)}</span>` : nothing}
            ${checks
              ? html`<span class="ui-cmth__checks" data-checks=${checks}><span class="tc-sr-only">, </span>${lucide(12, CHECK_ICON[checks])}${this.word(checks)}</span>`
              : nothing}
          </div>
          ${c.body ? html`<p class="ui-cmth__body" id=${bodyId} ?hidden=${!bodyOpen}>${c.body}</p>` : nothing}
        </div>
      </div>
      <div class="ui-cmth__cell ui-cmth__tools" role="gridcell">
        ${c.body
          ? html`<button
              type="button"
              class="ui-cmth__icon-btn ui-cmth__body-toggle"
              data-col=${col("body")}
              tabindex=${this.tab(key, col("body"))}
              aria-expanded=${bodyOpen ? "true" : "false"}
              aria-controls=${bodyId}
              @click=${() => this.toggleBody(c.sha)}
              @focus=${focus("body")}
            >
              ${lucide(14, textIcon)}<span class="tc-sr-only">${this.word("body")}</span>
            </button>`
          : nothing}
        <button type="button" class="ui-cmth__hash" data-col=${col("copy")} tabindex=${this.tab(key, col("copy"))} @click=${() => void this.copy(c.sha)} @focus=${focus("copy")}>
          <code>${short(c.sha)}</code>${lucide(12, copyIcon)}<span class="tc-sr-only">${this.word("copy")}</span>
        </button>
      </div>
    </div>`;
  }

  private renderMerge(c: CommitItem) {
    const key = `merge:${c.sha}`;
    const open = this.expanded.includes(c.sha);
    const count = c.merge!.commits.length;
    return html`<div class="ui-cmth__row ui-cmth__merge-row" role="row" data-row=${key}>
      <div class="ui-cmth__cell ui-cmth__merge" role="gridcell">
        <button
          type="button"
          class="ui-cmth__merge-toggle"
          data-col="0"
          tabindex=${this.tab(key, 0)}
          aria-expanded=${open ? "true" : "false"}
          @click=${() => this.toggleMerge(c.sha)}
          @focus=${() => {
            this.activeRow = key;
            this.activeCol = 0;
          }}
        >
          <span class="ui-cmth__chev" aria-hidden="true">${lucide(14, chevron)}</span>${lucide(14, mergeIcon)}
          ${fill(this.word("merged"), { count, branch: c.merge!.branch })}
        </button>
      </div>
    </div>`;
  }

  protected override render() {
    const rows = this.rows;
    const pickedTwo = this.selected.filter((s) => this.all.has(s)).length === 2;
    const sorted = pickedTwo ? this.selected.map((s) => this.all.get(s)!).sort((a, b) => toMs(a.time) - toMs(b.time)) : [];
    const subtitle = this.description ?? (this.branch || undefined);
    return html`${this.heading ? cardHead({ icon: commitIcon, title: this.heading, subtitle, id: `${this.uid}-title` }) : nothing}
      <div class="ui-cmth__card">
        ${this.comparable && this.commits.length
          ? html`<div class="ui-cmth__bar">
              <span class="ui-cmth__hint">${pickedTwo ? nothing : this.word("compareHint")}</span>
              <button type="button" class="tc-btn-sm ui-cmth__compare" ?disabled=${!pickedTwo} @click=${() => this.compare()}>
                ${pickedTwo ? fill(this.word("compare"), { from: short(sorted[0].sha), to: short(sorted[1].sha) }) : this.word("compareIdle")}
              </button>
            </div>`
          : nothing}
        ${this.commits.length
          ? html`<div
              class="ui-cmth__grid"
              role="grid"
              aria-labelledby=${this.heading ? `${this.uid}-title` : nothing}
              aria-label=${this.heading ? nothing : this.word("select")}
              aria-describedby=${`${this.uid}-keys`}
              @keydown=${this.onGridKey}
            >
              ${rows.map((r) =>
                r.type === "day"
                  ? html`<div class="ui-cmth__row ui-cmth__day-row" role="row"><div class="ui-cmth__day" role="rowheader">${r.label}</div></div>`
                  : r.type === "merge"
                    ? this.renderMerge(r.commit)
                    : this.renderCommit(r.commit, r.nested),
              )}
            </div>`
          : html`<p class="ui-cmth__empty">${this.word("empty")}</p>`}
        ${this.hasMore
          ? html`<div class="ui-cmth__more">
              <button type="button" class="tc-btn-sm ui-cmth__load" ?disabled=${this.loading} aria-busy=${this.loading ? "true" : "false"} @click=${() => this.loadMore()}>
                ${this.loading ? this.word("loading") : this.word("loadMore")}
              </button>
            </div>`
          : nothing}
      </div>
      <span class="tc-sr-only" id=${`${this.uid}-keys`}>${this.word("keys")}</span>
      <span class="tc-sr-only" role="status">${this.announce}</span>`;
  }

  static override css = commitHistoryCss;
}

if (!customElements.get("tc-commit-history")) customElements.define("tc-commit-history", TcCommitHistory);
declare global {
  interface HTMLElementTagNameMap {
    "tc-commit-history": TcCommitHistory;
  }
}
