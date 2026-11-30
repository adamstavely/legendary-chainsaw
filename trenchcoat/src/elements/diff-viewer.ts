import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import "./code-block";

/*
 * <tc-diff-viewer> – the changes to a set of files: totals at the top, then a row per file with its status and lines
 * added and removed, which opens to a line diff (tc-code-block's, with long unchanged runs folded). Only open files draw
 * a diff, so a large change stays quick. The rows are an accordion: ↑ ↓ Home End move, Enter or Space opens.
 * `steps` walks a run of edits one at a time instead: a scrubber with previous, next and play over the edits in order,
 * each showing its own files' diff and who made it when (← → move, the slider follows; `step` is controllable).
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-diff-viewer .files=${[{ path: "src/a.ts", before: "…", after: "…" }]}></tc-diff-viewer>
 */

export type DiffFileStatus = "added" | "modified" | "deleted" | "renamed";
export type DiffFile = {
  /** The file's path, which also identifies it */
  path: string;
  /** Its text before; omit or "" for a new file */
  before?: string;
  /** Its text after; omit or "" for a deleted file */
  after?: string;
  /** By default worked out from the texts and `previousPath` */
  status?: DiffFileStatus;
  /** The old path of a renamed file */
  previousPath?: string;
  /** The language for the colours; by default the path's extension */
  language?: string;
  /** A file with no text to compare: the row says so, and doesn't open */
  binary?: boolean;
};
/** One edit in a run of edits: what it did, who made it and when, and the files it changed */
export type DiffStep = {
  /** Identifies it */
  id: string;
  /** What it did: "Tightened the aims" */
  label: string;
  /** Who made it */
  author?: string;
  /** When, shown as given: "May 3 · 10:12" */
  at?: string;
  /** The files it changed, as in `files` */
  files: DiffFile[];
};
export type DiffViewerExpandedChange = { expanded: string[]; path: string };
/** The edit shown changed: its place in `steps` and its id */
export type DiffViewerStepChange = { step: number; id: string };
export type DiffViewerLabels = Record<DiffFileStatus | "binary" | "empty" | "expandAll" | "collapseAll" | "edits" | "edit" | "previousEdit" | "nextEdit" | "play" | "pause", string>;
export const defaultDiffViewerLabels: DiffViewerLabels = {
  added: "Added",
  modified: "Modified",
  deleted: "Deleted",
  renamed: "Renamed",
  binary: "Binary file",
  empty: "No changes",
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  edits: "Edits",
  edit: "Edit",
  previousEdit: "Previous edit",
  nextEdit: "Next edit",
  play: "Play the edits",
  pause: "Pause",
};

/** The status a file's texts and paths say it has */
export function diffFileStatus(file: DiffFile): DiffFileStatus {
  if (file.status) return file.status;
  if (file.previousPath && file.previousPath !== file.path) return "renamed";
  if (!file.binary && !file.before && file.after) return "added";
  if (!file.binary && file.before && !file.after) return "deleted";
  return "modified";
}

/** A text's lines; "" is none, and a final newline doesn't start another */
const linesOf = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));
/** Myers' diff is O((n + m) · edits); past this many steps the counts come from the lines each side has that the other lacks */
const MAX_STEPS = 50_000_000;

/** Lines added and removed in a file: a line-level Myers diff, counted rather than drawn, so a scattered change to a
 *  long file counts only the lines that changed */
export function diffFileCounts(file: DiffFile): { additions: number; deletions: number } {
  if (file.binary) return { additions: 0, deletions: 0 };
  const a = linesOf(file.before ?? "");
  const b = linesOf(file.after ?? "");
  // The unchanged start and end don't take part
  let lo = 0;
  while (lo < a.length && lo < b.length && a[lo] === b[lo]) lo++;
  let ha = a.length;
  let hb = b.length;
  while (ha > lo && hb > lo && a[ha - 1] === b[hb - 1]) {
    ha--;
    hb--;
  }
  const n = ha - lo;
  const m = hb - lo;
  if (!n || !m) return { additions: m, deletions: n };
  const total = n + m;
  const budget = Math.max(1, Math.floor(MAX_STEPS / total));
  // Forward Myers: v[k] is the furthest x on diagonal k after d edits; the first d that reaches the end is the shortest
  const v = new Int32Array(2 * Math.min(total, budget) + 3);
  const off = Math.min(total, budget) + 1;
  for (let d = 0; d <= Math.min(total, budget); d++) {
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[lo + x] === b[lo + y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      // d edits, and the common lines are (n + m - d) / 2
      if (x >= n && y >= m) return { additions: (m - n + d) / 2, deletions: (n - m + d) / 2 };
    }
  }
  // Too far apart to diff exactly: the lines on each side that the other side doesn't have, counted with repeats
  const left = new Map<string, number>();
  for (let i = lo; i < ha; i++) left.set(a[i], (left.get(a[i]) ?? 0) + 1);
  let additions = 0;
  for (let i = lo; i < hb; i++) {
    const had = left.get(b[i]) ?? 0;
    if (had) left.set(b[i], had - 1);
    else additions++;
  }
  return { additions, deletions: n - (m - additions) };
}

/* After Lucide: file-diff, chevron-right (ISC licence) */
const headIcon = svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M9 10h6"></path><path d="M12 13V7"></path><path d="M9 17h6"></path>`;
const chevron = html`<svg class="ui-dfv__chevron" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="m9 18 6-6-6-6"></path>`}</svg>`;
/* After Lucide: chevron-left, chevron-right, play, pause (ISC licence) */
const stepIcon = (d: string) => html`<svg class="ui-dfv__step-icon" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
const prevIcon = stepIcon("m15 18-6-6 6-6");
const nextIcon = stepIcon("m9 18 6-6-6-6");
const playIcon = stepIcon("M7 4.5v15l12-7.5Z");
const pauseIcon = stepIcon("M8 5v14M16 5v14");
// The block's own parts, hidden below: ui-cblk__name, ui-cblk__title, ui-cblk__stat, ui-cblk__lang
const count = (n: number) => n.toLocaleString("en-US");

/**
 * The changes to a set of files: a row per file with its status and line counts, opening to a line diff.
 * @tag tc-diff-viewer
 * @fires tc-expanded-change - A file was opened or closed, or all of them ({ expanded, path }: DiffViewerExpandedChange); cancelable – prevented, `expanded` stays as it was
 * @fires tc-step-change - With `steps`, another edit was shown ({ step, id }: DiffViewerStepChange); cancelable – prevented, `step` stays as it was (controlled use: set `step` from the event); Play stops when `step` doesn't follow
 */
export class TcDiffViewer extends TcElement {
  static override ui = "dfv";

  /** The heading; empty leaves the header out */
  @property() accessor heading = "Changes";
  /** Small text under the heading – the branch, or what it's compared with */
  @property() accessor description = "";
  /** The changed files, in the order to show them */
  @property({ attribute: false }) accessor files: DiffFile[] = [];
  /** The paths of the open files; unset opens the first `autoExpand` */
  @property({ attribute: false }) accessor expanded: string[] | undefined = undefined;
  /** How many files start open when `expanded` is unset */
  @property({ type: Number, attribute: "auto-expand" }) accessor autoExpand = 3;
  /** Height in px at which one file's diff scrolls; 0 lets it grow */
  @property({ type: Number, attribute: "max-height" }) accessor maxHeight = 360;
  /** Wrap long lines instead of scrolling sideways */
  @property({ type: Boolean }) accessor wrap = false;
  /** Renames the status words and buttons */
  @property({ attribute: false }) accessor labels: Partial<DiffViewerLabels> = {};
  /** A run of edits to walk one at a time, oldest first; set, it shows the current edit's files in place of `files` */
  @property({ attribute: false }) accessor steps: DiffStep[] = [];
  /** With `steps`, the edit shown – its place in `steps`, from 0 */
  @property({ type: Number }) accessor step = 0;
  /** With `steps`, how long Play shows each edit, in ms */
  @property({ type: Number, attribute: "play-ms" }) accessor playMs = 2500;

  @state() private accessor message = "";
  /** @internal Play is walking the edits */
  @state() private accessor playing = false;
  private timer = 0;
  /** Where Play's last tick moved from: a tick that finds the edit still there stops (the page held `step`) */
  private tickFrom = -1;
  private counts = new Map<string, { file: DiffFile; counts: { additions: number; deletions: number } }>();

  private get words() {
    return { ...defaultDiffViewerLabels, ...this.labels };
  }
  /** The edit shown, when walking `steps` */
  private get current() {
    return this.steps.length ? this.steps[Math.max(0, Math.min(this.steps.length - 1, Math.round(this.step) || 0))] : undefined;
  }
  /** The files shown: the current edit's, or `files` */
  private get shownFiles() {
    return this.current?.files ?? this.files;
  }
  private get openable() {
    return this.shownFiles.filter((f) => !f.binary);
  }
  private get open() {
    return this.expanded ?? this.openable.slice(0, this.autoExpand).map((f) => f.path);
  }
  private countsOf(file: DiffFile) {
    const had = this.counts.get(file.path);
    if (had && had.file === file) return had.counts;
    const counts = diffFileCounts(file);
    this.counts.set(file.path, { file, counts });
    return counts;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("files") || changed.has("steps") || changed.has("step")) {
      const files = this.shownFiles;
      for (const path of [...this.counts.keys()]) if (!files.some((f) => f.path === path)) this.counts.delete(path);
    }
    if (this.playing && !this.steps.length) this.stop();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.stop();
  }

  /* ---------- Walking the edits ---------- */

  /** The current edit's place, within `steps` */
  private get at() {
    return this.steps.length ? this.steps.indexOf(this.current!) : 0;
  }

  /** Shows edit `to`, unless the page prevents it; says which edit it is */
  private go(to: number) {
    const n = this.steps.length;
    if (!n) return false;
    const next = Math.max(0, Math.min(n - 1, to));
    if (next === this.at) return false;
    const target = this.steps[next];
    if (!this.emit<DiffViewerStepChange>("tc-step-change", { step: next, id: target.id }, { cancelable: true })) {
      // Controlled: `step` changes when the page says so
      this.requestUpdate();
      return false;
    }
    this.step = next;
    this.message = this.stepWords(next);
    return true;
  }

  /** "Edit 3 of 8: Tightened the aims, by Ada Okafor, May 3" */
  private stepWords(i: number) {
    const s = this.steps[i];
    return `${this.words.edit} ${i + 1} of ${this.steps.length}: ${s.label}${s.author ? `, by ${s.author}` : ""}${s.at ? `, ${s.at}` : ""}`;
  }

  private stop() {
    clearInterval(this.timer);
    this.timer = 0;
    this.playing = false;
  }

  private togglePlay() {
    if (this.playing) {
      this.stop();
      return;
    }
    // From the end, Play starts over
    if (this.at >= this.steps.length - 1) this.go(0);
    this.playing = true;
    this.tickFrom = -1;
    this.timer = window.setInterval(() => {
      const at = this.at;
      if (at >= this.steps.length - 1 || at === this.tickFrom) return this.stop();
      this.tickFrom = at;
      this.go(at + 1);
      if (this.at >= this.steps.length - 1) this.stop();
    }, Math.max(250, this.playMs));
  }

  private onStepKey = (e: KeyboardEvent) => {
    // The slider moves itself with the arrows; the buttons move the edits
    if ((e.target as HTMLElement).classList.contains("ui-dfv__range")) return;
    const to = e.key === "ArrowLeft" ? this.at - 1 : e.key === "ArrowRight" ? this.at + 1 : e.key === "Home" ? 0 : e.key === "End" ? this.steps.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    this.stop();
    this.go(to);
  };

  private renderSteps() {
    const words = this.words;
    const n = this.steps.length;
    const at = this.at;
    const s = this.steps[at];
    return html`<div class="ui-dfv__steps" role="group" aria-label=${words.edits} @keydown=${this.onStepKey}>
      <div class="ui-dfv__step-controls">
        <button type="button" class="ui-dfv__step-btn" aria-label=${words.previousEdit} ?disabled=${at === 0} @click=${() => (this.stop(), this.go(at - 1))}>${prevIcon}</button>
        <button type="button" class="ui-dfv__step-btn ui-dfv__play" aria-label=${this.playing ? words.pause : words.play} @click=${() => this.togglePlay()}>${this.playing ? pauseIcon : playIcon}</button>
        <button type="button" class="ui-dfv__step-btn" aria-label=${words.nextEdit} ?disabled=${at === n - 1} @click=${() => (this.stop(), this.go(at + 1))}>${nextIcon}</button>
        <input
          type="range"
          class="ui-dfv__range"
          min="0"
          max=${n - 1}
          step="1"
          .value=${live(String(at))}
          aria-label=${words.edit}
          aria-valuetext=${this.stepWords(at)}
          @input=${(e: Event) => {
            this.stop();
            const input = e.target as HTMLInputElement;
            if (!this.go(Number(input.value))) input.value = String(this.at);
          }}
        />
        <span class="ui-dfv__step-count" aria-hidden="true">${at + 1} / ${n}</span>
      </div>
      <p class="ui-dfv__step-info">
        <span class="ui-dfv__step-label">${s.label}</span>
        ${s.author || s.at ? html`<span class="ui-dfv__step-meta">${[s.author, s.at].filter(Boolean).join(" · ")}</span>` : nothing}
      </p>
    </div>`;
  }

  private setExpanded(expanded: string[], path: string) {
    if (!this.emit<DiffViewerExpandedChange>("tc-expanded-change", { expanded, path }, { cancelable: true })) return false;
    this.expanded = expanded;
    return true;
  }

  private toggle(path: string) {
    const open = this.open;
    const name = path.slice(path.lastIndexOf("/") + 1);
    const closing = open.includes(path);
    // Said only when it happened: a prevented change leaves the file as it was
    if (this.setExpanded(closing ? open.filter((p) => p !== path) : [...open, path], path)) this.message = `${name} ${closing ? "closed" : "open"}`;
  }

  private onKey = (e: KeyboardEvent) => {
    const rows = [...this.querySelectorAll<HTMLButtonElement>(".ui-dfv__toggle:not(:disabled)")];
    const i = rows.indexOf(e.target as HTMLButtonElement);
    if (i < 0) return;
    const to = e.key === "ArrowDown" ? (i + 1) % rows.length : e.key === "ArrowUp" ? (i - 1 + rows.length) % rows.length : e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    rows[to].focus();
  };

  private row(file: DiffFile) {
    const words = this.words;
    const status = diffFileStatus(file);
    const open = !file.binary && this.open.includes(file.path);
    const { additions, deletions } = this.countsOf(file);
    const cut = file.path.lastIndexOf("/") + 1;
    return html`<li class="ui-dfv__file" data-path=${file.path} data-status=${status}>
      <button type="button" class="ui-dfv__toggle" aria-expanded=${ifDefined(file.binary ? undefined : open ? "true" : "false")} ?disabled=${file.binary} @click=${() => this.toggle(file.path)}>
        ${file.binary ? html`<span class="ui-dfv__chevron-gap" aria-hidden="true"></span>` : chevron}
        <span class="ui-dfv__path" title=${file.previousPath ? `${file.previousPath} → ${file.path}` : file.path}>
          <span class="ui-dfv__dir">${file.previousPath ? `${file.previousPath} → ` : ""}${file.path.slice(0, cut)}</span><span class="ui-dfv__base">${file.path.slice(cut)}</span>
        </span>
        <span class="ui-dfv__status">${words[status]}</span>
        ${file.binary
          ? html`<span class="ui-dfv__note">${words.binary}</span>`
          : html`<span class="ui-dfv__counts"><span class="ui-dfv__plus">+${count(additions)}</span> <span class="ui-dfv__minus">−${count(deletions)}</span></span>`}
      </button>
      ${open
        ? html`<div class="ui-dfv__body"><tc-code-block
            bare
            .filename=${file.path}
            .code=${file.after ?? ""}
            .current=${file.before ?? ""}
            .view=${"diff"}
            .language=${file.language ?? file.path.slice(file.path.lastIndexOf(".") + 1)}
            .maxHeight=${this.maxHeight}
            .wrap=${this.wrap}
            @tc-view-change=${(e: Event) => {
              e.stopPropagation();
              e.preventDefault();
            }}
          ></tc-code-block></div>`
        : nothing}
    </li>`;
  }

  protected override render() {
    const words = this.words;
    const files = this.shownFiles;
    const totals = files.reduce(
      (t, f) => {
        const c = this.countsOf(f);
        return { additions: t.additions + c.additions, deletions: t.deletions + c.deletions };
      },
      { additions: 0, deletions: 0 },
    );
    const allOpen = this.openable.length > 0 && this.openable.every((f) => this.open.includes(f.path));
    const aside = files.length
      ? html`<span class="ui-dfv__totals">${count(files.length)} ${files.length === 1 ? "file" : "files"} <span class="ui-dfv__plus">+${count(totals.additions)}</span> <span class="ui-dfv__minus">−${count(totals.deletions)}</span></span>`
      : nothing;
    return html`${this.heading ? cardHead({ icon: headIcon, title: this.heading, subtitle: this.description, aside }) : nothing}
      <div class="ui-dfv__card">
        ${this.steps.length ? this.renderSteps() : nothing}
        ${files.length
          ? html`${this.openable.length > 1
                ? html`<div class="ui-dfv__bar"><button type="button" class="ui-dfv__all" @click=${() => this.setExpanded(allOpen ? [] : this.openable.map((f) => f.path), "")}>${allOpen ? words.collapseAll : words.expandAll}</button></div>`
                : nothing}
              <ul class="ui-dfv__list" aria-label=${this.heading || "Changed files"} @keydown=${this.onKey}>${repeat(files, (f) => f.path, (f) => this.row(f))}</ul>`
          : html`<p class="ui-dfv__empty">${words.empty}</p>`}
      </div>
      <span class="ui-dfv__sr" role="status">${this.message}</span>`;
  }

  static override css = /* css */ `
[data-ui="dfv"] {
  box-sizing: border-box;
  display: block;
  container-type: inline-size;
  min-width: 0;
  width: 100%;
  color: var(--tc-text-primary);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  -webkit-font-smoothing: antialiased;
}
[data-ui="dfv"] *, [data-ui="dfv"] *::before, [data-ui="dfv"] *::after { box-sizing: border-box; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="dfv"] {
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
}
:where([data-look="standard"], [data-look="standard"] *)[data-ui="dfv"] .ui-dfv__card {
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-on-tray);
  box-shadow: var(--tc-card-shadow);
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="dfv"] {
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-card-shadow);
}
.ui-dfv__card { overflow: hidden; }
:where([data-ui="dfv"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
[data-ui="dfv"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-dfv__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-dfv__totals { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-dfv__plus { color: var(--tc-status-success-fg); }
.ui-dfv__minus { color: var(--tc-status-danger-fg); }
.ui-dfv__bar { display: flex; justify-content: flex-end; padding: var(--tc-space-1) var(--tc-space-2); border-bottom: var(--tc-hairline) solid var(--tc-border-default); }
.ui-dfv__all { min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
.ui-dfv__all:hover { background: var(--tc-fill-default); }
.ui-dfv__list { margin: 0; padding: 0; list-style: none; }
.ui-dfv__file + .ui-dfv__file { border-top: var(--tc-hairline) solid var(--tc-border-default); }
.ui-dfv__toggle {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2);
  width: 100%;
  min-height: var(--tc-control-h-md);
  padding: var(--tc-space-1) var(--tc-space-3);
  text-align: left;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-dfv__toggle:hover:not(:disabled) { background: var(--tc-fill-subtle); }
.ui-dfv__toggle:disabled { cursor: default; }
.ui-dfv__chevron { flex: none; width: 14px; height: 14px; fill: none; stroke: var(--tc-icon-muted); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transition: transform var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-dfv__chevron-gap { flex: none; width: 14px; }
.ui-dfv__toggle[aria-expanded="true"] .ui-dfv__chevron { transform: rotate(90deg); }
/* The directory gives way first, so the file's name stays */
.ui-dfv__path { display: flex; flex: 1; min-width: 0; font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); white-space: nowrap; }
.ui-dfv__dir { flex: 0 1 auto; min-width: 0; overflow: hidden; color: var(--tc-text-muted); text-overflow: ellipsis; }
.ui-dfv__base { flex: 0 0 auto; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.ui-dfv__status { flex: none; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
[data-status="added"] > .ui-dfv__toggle .ui-dfv__status { color: var(--tc-status-success-fg); }
[data-status="deleted"] > .ui-dfv__toggle .ui-dfv__status { color: var(--tc-status-danger-fg); }
.ui-dfv__counts, .ui-dfv__note { flex: none; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-dfv__body { border-top: var(--tc-hairline) solid var(--tc-border-default); }
/* The row already says the name and counts: the block keeps the name only to name its region */
.ui-dfv__body .ui-cblk__name, .ui-dfv__body .ui-cblk__title > svg, .ui-dfv__body .ui-cblk__stat { display: none; }
.ui-dfv__body .ui-cblk__name + .ui-cblk__lang::before { content: none; }
.ui-dfv__empty { margin: 0; padding: var(--tc-space-6) var(--tc-space-3); color: var(--tc-text-muted); text-align: center; }
/* Walking the edits: previous, play, next and the slider, then what the edit did, who and when */
.ui-dfv__steps { display: grid; gap: var(--tc-space-1); padding: var(--tc-space-2) var(--tc-space-3); border-bottom: var(--tc-hairline) solid var(--tc-border-default); }
.ui-dfv__step-controls { display: flex; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-dfv__step-btn {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: var(--tc-control-h-sm);
  height: var(--tc-control-h-sm);
  border-radius: var(--tc-control-radius-sm);
  color: var(--tc-text-secondary);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-dfv__step-btn:hover:not(:disabled) { background: var(--tc-fill-default); color: var(--tc-text-primary); }
.ui-dfv__step-btn:disabled { color: var(--tc-text-disabled); cursor: default; }
.ui-dfv__step-icon { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ui-dfv__play .ui-dfv__step-icon { fill: currentColor; stroke-width: 1.5; }
.ui-dfv__range { flex: 1; min-width: 0; margin: 0 var(--tc-space-1); accent-color: var(--tc-accent); cursor: pointer; }
[data-ui="dfv"] .ui-dfv__range:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-dfv__step-count { flex: none; min-width: 5ch; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; text-align: right; }
.ui-dfv__step-info { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--tc-space-2); margin: 0; min-width: 0; }
.ui-dfv__step-label { min-width: 0; color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-dfv__step-meta { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
@container (max-width: 420px) {
  .ui-dfv__status { display: none; }
}
/* Play changes what's shown by itself: left out for people who ask for less motion */
@media (prefers-reduced-motion: reduce) {
  .ui-dfv__play { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="dfv"] *, [data-ui="dfv"] *::before, [data-ui="dfv"] *::after { transition: none !important; }
}
`;
}

if (!customElements.get("tc-diff-viewer")) customElements.define("tc-diff-viewer", TcDiffViewer);
declare global {
  interface HTMLElementTagNameMap {
    "tc-diff-viewer": TcDiffViewer;
  }
}
