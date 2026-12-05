import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { formatDate } from "./internal/util";
import {
  defaultAnomalyLabels,
  defaultAnomalyStatusLabels,
  defaultAnomalyConfidenceLabels,
  anomalyExpected,
  anomalyPoint,
  type AnomalyPoint,
  type AnomalyCause,
  type AnomalyEvidence,
  type AnomalySegment,
  type AnomalyAction,
  type AnomalyStatus,
  type AnomalyStatusChange,
  type AnomalyActionEvent,
  type AnomalyTarget,
  type AnomalyEvidenceOpen,
  type AnomalyLabels,
} from "./internal/anomaly";
import "./line-chart";

/*
 * <tc-anomaly-card> – one value that left its expected range, and what to do about it: a spend spike, a drop in a
 * judge score, a latency jump. A headline in words – "$1,240 over expected on 14 Nov" and "Spend was $1,640 against an
 * expected $400 – 310% above" – over a small line chart (tc-line-chart, bare) with the expected range as a band and the
 * expected value as a dashed line. Then the likely cause and any others (each with its share, how sure, when it went
 * live, a line on why), the evidence rows the page supplies, the places it clusters, and the actions: the page's
 * remedies (`actions` – "Roll back to v13", "Set a limit"), Investigate and Mark as expected.
 *   · an action with `confirm` asks first – what it does, a line each – and the confirmation takes focus; Escape or
 *     Cancel return to the action. Confirming fires tc-action; preventDefault() keeps the confirmation open
 *   · an action with `status` moves the card to it; so does Mark as expected ("expected"). Off "open" the card folds to
 *     one line with Undo. `status` changes on its own unless a tc-status-change listener calls preventDefault()
 *   · the chart is a tab stop of its own; it's summed up in a sentence, and "Show as table" swaps in a real table
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-anomaly-card metric="Spend" .format=${{ style: "currency", currency: "USD" }} .series=${[…]} .causes=${[…]}></tc-anomaly-card>
 */

/** trending-up: Lucide (ISC, lucide.dev) */
const spikeIcon = svg`<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline>`;

export type { AnomalyPoint, AnomalyConfidence, AnomalyCause, AnomalyEvidence, AnomalySegment, AnomalyAction, AnomalyStatus, AnomalyStatusChange, AnomalyActionEvent, AnomalyTarget, AnomalyEvidenceOpen, AnomalyLabels } from "./internal/anomaly";
export { defaultAnomalyLabels, defaultAnomalyStatusLabels, defaultAnomalyConfidenceLabels, anomalyExpected, anomalyPoint } from "./internal/anomaly";

let uidCount = 0;

/**
 * One value that left its expected range – the deviation in words, a chart with the expected band, the likely cause,
 * evidence and where it clusters, and the remedies, Investigate and Mark as expected with Undo.
 * @tag tc-anomaly-card
 * @fires tc-status-change - Marked as expected, moved by an action, or back to open ({ status }: AnomalyStatusChange); cancelable – prevented, `status` stays as it was
 * @fires tc-action - An action was pressed, or confirmed when it asks first ({ id, action, target }: AnomalyActionEvent); cancelable – prevented, the confirmation stays and `status` doesn't move
 * @fires tc-investigate - Investigate was pressed ({ target }: AnomalyTarget)
 * @fires tc-evidence-open - An evidence row was opened ({ id, evidence }: AnomalyEvidenceOpen)
 */
export class TcAnomalyCard extends TcElement {
  static override ui = "anc";

  /** The heading */
  @property() accessor heading = "Anomaly";
  /** One line under the heading – the workspace, "1,284 chats scored" */
  @property() accessor description: string | undefined = undefined;
  /** What's measured, starting the line under the headline – "Spend", "Correctness" */
  @property() accessor metric = "It";
  /** The values round the anomaly, oldest first */
  @property({ attribute: false }) accessor series: AnomalyPoint[] = [];
  /** The anomaly's point, epoch ms; by default the one furthest from what was expected */
  @property({ type: Number }) accessor at: number | undefined = undefined;
  /** How values read: Intl.NumberFormat options ({ style: "currency", currency: "USD" }) or a function */
  @property({ attribute: false }) accessor format: Intl.NumberFormatOptions | ((value: number) => string) | undefined = undefined;
  /** Written after each value – " ms" */
  @property() accessor unit = "";
  /** What drove it, the likeliest first */
  @property({ attribute: false }) accessor causes: AnomalyCause[] = [];
  /** Runs, requests or failing chats that point to the cause */
  @property({ attribute: false }) accessor evidence: AnomalyEvidence[] = [];
  /** Where it clusters – topics, regions – with their share */
  @property({ attribute: false }) accessor segments: AnomalySegment[] = [];
  /** The remedies, the main one first – "Roll back to v13", "Set a limit" */
  @property({ attribute: false }) accessor actions: AnomalyAction[] = [];
  /** "open", "expected" or an action's status. Changed by the card unless a tc-status-change listener calls preventDefault() */
  @property({ reflect: true }) accessor status: AnomalyStatus = "open";
  /** The words for each status, merged over defaultAnomalyStatusLabels */
  @property({ attribute: false }) accessor statusLabels: Record<string, string> = {};
  /** The card's words, merged over defaultAnomalyLabels */
  @property({ attribute: false }) accessor labels: Partial<AnomalyLabels> = {};
  /** The language for numbers and dates, e.g. "en-GB"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** The time zone dates are read in */
  @property({ attribute: "time-zone" }) accessor timeZone = "UTC";

  /** @internal The chart is shown as a table */
  @state() accessor table = false;
  /** @internal The action asking for confirmation */
  @state() accessor confirming: string | null = null;
  /** @internal The polite announcement */
  @state() accessor announce = "";

  private uid = `tc-anc-${++uidCount}`;
  /** Where Undo sends focus */
  private back = ".ui-anc__dismiss";

  private get w(): AnomalyLabels {
    return { ...defaultAnomalyLabels, ...this.labels };
  }
  private statusWord(s: string) {
    return this.statusLabels[s] ?? defaultAnomalyStatusLabels[s] ?? s;
  }
  private num(v: number) {
    const f = this.format;
    if (typeof f === "function") return f(v) + this.unit;
    try {
      return new Intl.NumberFormat(this.locale, f ?? { maximumFractionDigits: 1 }).format(v) + this.unit;
    } catch {
      return new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }).format(v) + this.unit;
    }
  }
  private pct(v: number) {
    return new Intl.NumberFormat(this.locale, { style: "percent", maximumFractionDigits: 0 }).format(v);
  }
  private day(ms: number) {
    return formatDate(ms, this.locale, { day: "numeric", month: "short", timeZone: this.timeZone });
  }
  private time(ms: number) {
    return formatDate(ms, this.locale, { hour: "numeric", minute: "2-digit", timeZone: this.timeZone });
  }
  private moveFocus(sel: string) {
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(sel)?.focus());
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("status") && this.status !== "open") this.confirming = null;
  }

  private setStatus(next: AnomalyStatus, from?: string) {
    if (next === this.status) return;
    if (!this.emit<AnomalyStatusChange>("tc-status-change", { status: next }, { cancelable: true })) return;
    this.status = next;
    this.announce = next === "open" ? this.w.reopened : this.statusWord(next);
    if (from) this.back = from;
    this.moveFocus(next === "open" ? this.back : ".ui-anc__undo");
  }

  private run(a: AnomalyAction) {
    if (!this.emit<AnomalyActionEvent>("tc-action", { id: a.id, action: a, target: this.causes[0] ?? null }, { cancelable: true })) return;
    this.confirming = null;
    const sel = `.ui-anc__action[data-id="${CSS.escape(a.id)}"]`;
    if (a.status) this.setStatus(a.status, sel);
    else if (a.confirm) this.moveFocus(sel);
  }
  private ask(a: AnomalyAction) {
    if (!a.confirm) return this.run(a);
    this.confirming = a.id;
    this.moveFocus(".ui-anc__go");
  }
  private cancel() {
    const id = this.confirming;
    this.confirming = null;
    if (id) this.moveFocus(`.ui-anc__action[data-id="${CSS.escape(id)}"]`);
  }

  /* ---------- Rendering ---------- */

  private renderTable() {
    const w = this.w;
    return html`<table class="ui-anc__table">
      <caption class="ui-anc__sr">${w.chart}</caption>
      <thead>
        <tr><th scope="col">When</th><th scope="col" class="ui-anc__num">${this.metric}</th><th scope="col" class="ui-anc__num">${w.expected}</th></tr>
      </thead>
      <tbody>
        ${this.series.map((p) => {
          const e = anomalyExpected(p);
          const range = p.low !== undefined && p.high !== undefined ? `${this.num(p.low)}–${this.num(p.high)}` : e !== undefined ? this.num(e) : "–";
          return html`<tr><th scope="row">${this.day(p.at)}</th><td class="ui-anc__num">${this.num(p.value)}</td><td class="ui-anc__num">${range}</td></tr>`;
        })}
      </tbody>
    </table>`;
  }

  private renderChart() {
    const s = this.series;
    const banded = s.every((p) => p.low !== undefined && p.high !== undefined);
    const expected = s.some((p) => p.expected !== undefined);
    return html`<tc-line-chart
      class="ui-anc__chart"
      bare
      heading=${this.w.chart}
      x-type="date"
      .x=${"at"}
      .y=${"value"}
      .lower=${banded ? "low" : undefined}
      .upper=${banded ? "high" : undefined}
      .compare=${expected ? "expected" : undefined}
      compare-label=${this.w.expected}
      current-label=${this.metric}
      .format=${(v: number) => this.num(v)}
      .locale=${this.locale}
      .height=${140}
      .data=${s}
    ></tc-line-chart>`;
  }

  private renderCauses(extra: number | undefined) {
    const w = this.w;
    const id = `${this.uid}-causes`;
    const many = this.causes.length > 1;
    return html`<section class="ui-anc__section" aria-labelledby=${id}>
      <h4 class="ui-anc__sub" id=${id}>${many ? w.causes : w.likely}</h4>
      <ul class="ui-anc__causes">
        ${this.causes.map((c, i) => {
          const share = c.share === undefined ? undefined : Math.max(0, Math.min(1, c.share));
          const meta = [c.kind, c.at !== undefined ? this.day(c.at) : ""].filter(Boolean).join(" · ");
          return html`<li class="ui-anc__cause" data-id=${c.id}>
            <span class="ui-anc__cause-top">
              ${i === 0 && many ? html`<span class="ui-anc__likely">${w.likely}</span>` : nothing}
              <span class="ui-anc__cause-name">${c.name}</span>
              ${meta ? html`<span class="ui-anc__cause-kind">${meta}</span>` : nothing}
              ${c.confidence ? html`<span class="ui-anc__pill" data-confidence=${c.confidence}>${defaultAnomalyConfidenceLabels[c.confidence]}</span>` : nothing}
              ${share !== undefined
                ? html`<span class="ui-anc__cause-share">${this.pct(share)} ${w.share}${extra !== undefined ? ` (${this.num(extra * share)})` : ""}</span>`
                : nothing}
            </span>
            ${share !== undefined ? html`<span class="ui-anc__track" aria-hidden="true"><span class="ui-anc__fill" style=${`inline-size: ${share * 100}%`}></span></span>` : nothing}
            ${c.note ? html`<span class="ui-anc__note">${c.note}</span>` : nothing}
          </li>`;
        })}
      </ul>
    </section>`;
  }

  private renderEvidence() {
    const id = `${this.uid}-evidence`;
    return html`<section class="ui-anc__section" aria-labelledby=${id}>
      <h4 class="ui-anc__sub" id=${id}>${this.w.evidence}</h4>
      <ul class="ui-anc__evidence">
        ${this.evidence.map((ev) => {
          const detail = [ev.at !== undefined ? this.time(ev.at) : "", ev.detail].filter(Boolean).join(" · ");
          return html`<li>
            <button type="button" class="ui-anc__ev" data-id=${ev.id} @click=${() => this.emit<AnomalyEvidenceOpen>("tc-evidence-open", { id: ev.id, evidence: ev })}>
              <span class="ui-anc__ev-what"
                >${ev.quote ? html`<q class="ui-anc__ev-label" data-quote>${ev.label}</q>` : html`<span class="ui-anc__ev-label">${ev.label}</span>`}${detail
                  ? html` <span class="ui-anc__ev-detail">${detail}</span>`
                  : nothing}</span
              >
              ${ev.value !== undefined ? html`<span class="ui-anc__ev-value">${this.num(ev.value)}</span>` : nothing}
            </button>
          </li>`;
        })}
      </ul>
    </section>`;
  }

  private renderSegments() {
    const id = `${this.uid}-segments`;
    const pct = (n: number) => this.pct(Math.max(0, Math.min(1, n)));
    return html`<section class="ui-anc__section" aria-labelledby=${id}>
      <h4 class="ui-anc__sub" id=${id}>${this.w.segments}</h4>
      <ul class="ui-anc__chips">
        ${[...this.segments]
          .sort((a, b) => b.share - a.share)
          .map(
            (s) => html`<li class="ui-anc__chip">
              <span class="ui-anc__chip-label">${s.label}</span>
              <span class="ui-anc__chip-share">${pct(s.share)}<span class="ui-anc__sr"> ${this.w.segmentShare}</span></span>
              <span class="ui-anc__chip-bar" aria-hidden="true"><span style=${`inline-size: ${pct(s.share)}`}></span></span>
            </li>`,
          )}
      </ul>
    </section>`;
  }

  private renderActions() {
    const w = this.w;
    const asking = this.actions.find((a) => a.id === this.confirming);
    if (asking?.confirm) {
      const c = asking.confirm;
      const id = `${this.uid}-confirm`;
      return html`<div
        class="ui-anc__confirm"
        role="group"
        aria-labelledby=${id}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          this.cancel();
        }}
      >
        <p class="ui-anc__confirm-title" id=${id}>${c.title ?? `${asking.label}?`}</p>
        ${c.items?.length ? html`<ul class="ui-anc__reverts">${c.items.map((r) => html`<li>${r}</li>`)}</ul>` : nothing}
        <div class="ui-anc__buttons">
          <button type="button" class="tc-btn-sm ui-anc__go" data-tone=${asking.tone ?? "primary"} @click=${() => this.run(asking)}>${c.go ?? asking.label}</button>
          <button type="button" class="tc-btn-sm ui-anc__cancel" @click=${() => this.cancel()}>${w.cancel}</button>
        </div>
      </div>`;
    }
    const likely = this.causes[0] ?? null;
    return html`<div class="ui-anc__buttons">
      ${this.actions.map((a, i) => html`<button type="button" class="tc-btn-sm ui-anc__action" data-id=${a.id} ?data-primary=${i === 0} @click=${() => this.ask(a)}>${a.label}</button>`)}
      <button type="button" class="tc-btn-sm ui-anc__investigate" @click=${() => this.emit<AnomalyTarget>("tc-investigate", { target: likely })}>${w.investigate}</button>
      <button type="button" class="tc-btn-sm ui-anc__dismiss" @click=${() => this.setStatus("expected", ".ui-anc__dismiss")}>${w.dismiss}</button>
    </div>`;
  }

  protected override render() {
    const w = this.w;
    const id = this.uid;
    const point = anomalyPoint(this.series, this.at);
    const open = this.status === "open";
    const head = cardHead({
      icon: spikeIcon,
      title: this.heading,
      subtitle: this.description,
      id: `${id}-title`,
      aside: point ? html`<span class="ui-anc__status" data-status=${this.status}><span class="ui-anc__dot" aria-hidden="true"></span>${this.statusWord(this.status)}</span>` : nothing,
    });
    if (!point) return html`${head}<div class="ui-anc__card"><p class="ui-anc__empty">${w.empty}</p></div>`;
    const expected = anomalyExpected(point);
    const dev = expected === undefined ? undefined : point.value - expected;
    const extra = dev === undefined ? undefined : Math.abs(dev);
    const s = this.series;
    const usual = s.filter((p) => p !== point);
    const lo = usual.length ? Math.min(...usual.map((p) => p.low ?? p.value)) : point.value;
    const hi = usual.length ? Math.max(...usual.map((p) => p.high ?? p.value)) : point.value;
    const summary = `${w.chart} from ${this.day(s[0].at)} to ${this.day(s[s.length - 1].at)}. Usually ${this.num(lo)}–${this.num(hi)}; on ${this.day(point.at)} it was ${this.num(point.value)}.`;
    const done = this.actions.find((a) => a.status === this.status)?.done ?? (this.status === "expected" ? w.dismissed : "");
    return html`
      <span class="ui-anc__sr" role="status">${this.announce}</span>
      ${head}
      <div class="ui-anc__card" ?data-done=${!open}>
        <div class="ui-anc__head">
          <p class="ui-anc__headline">
            ${dev !== undefined ? html`<strong>${this.num(Math.abs(dev))} ${dev >= 0 ? w.over : w.under}</strong> on ${this.day(point.at)}` : html`<strong>${this.num(point.value)}</strong> on ${this.day(point.at)}`}
          </p>
          ${expected !== undefined
            ? html`<p class="ui-anc__subline">
                ${this.metric} was ${this.num(point.value)} against an expected ${this.num(expected)}${expected !== 0
                  ? html` – <span class="ui-anc__off">${this.pct(Math.abs(dev! / expected))} ${dev! >= 0 ? w.above : w.below}</span>`
                  : nothing}
              </p>`
            : nothing}
        </div>
        ${open
          ? html`<figure class="ui-anc__figure">
                ${this.table ? this.renderTable() : this.renderChart()}
                <figcaption class="ui-anc__caption">
                  <span class="ui-anc__summary">${summary}</span>
                  <button type="button" class="ui-anc__toggle" aria-pressed=${this.table ? "true" : "false"} @click=${() => (this.table = !this.table)}>${w.table}</button>
                </figcaption>
              </figure>
              ${this.causes.length ? this.renderCauses(extra) : nothing} ${this.evidence.length ? this.renderEvidence() : nothing}
              ${this.segments.length ? this.renderSegments() : nothing}
              <div class="ui-anc__actions">${this.renderActions()}</div>`
          : html`<div class="ui-anc__actions ui-anc__folded">
              ${done ? html`<p class="ui-anc__done">${done}</p>` : nothing}
              <button type="button" class="tc-btn-sm ui-anc__undo" @click=${() => this.setStatus("open")}>${w.undo}</button>
            </div>`}
      </div>
    `;
  }

  static override css = /* css */ `
[data-ui="anc"] { position: relative; display: block; box-sizing: border-box; width: 100%; container-type: inline-size; font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); text-align: left; -webkit-font-smoothing: antialiased; }
/* Standard: a gray tray holding a white card */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="anc"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); color: var(--tc-text-muted); }
/* Clean: one quiet white card */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="anc"] { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); font-weight: var(--tc-font-weight-regular); color: var(--tc-text-secondary); }
[data-ui="anc"] *, [data-ui="anc"] *::before, [data-ui="anc"] *::after { box-sizing: border-box; }
:where([data-ui="anc"]) .ui-anc__toggle, :where([data-ui="anc"]) .ui-anc__ev { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="anc"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-anc__causes, .ui-anc__evidence, .ui-anc__chips, .ui-anc__sub, .ui-anc__figure { margin: 0; padding: 0; list-style: none; }
.ui-anc__card p { margin: 0; }
.ui-anc__sr { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
:where([data-look="standard"], [data-look="standard"] *).ui-anc__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
.ui-anc__status { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fill-subtle); color: var(--tc-text-secondary); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); white-space: nowrap; }
.ui-anc__status[data-status="open"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-anc__dot { width: var(--tc-space-1-5); height: var(--tc-space-1-5); border-radius: var(--tc-radius-full); background: currentColor; }
/* ----- Headline ----- */
.ui-anc__head { display: grid; gap: var(--tc-space-0-5); padding: var(--tc-space-4) var(--tc-space-4) var(--tc-space-2); }
:where([data-look="clean"], [data-look="clean"] *).ui-anc__head { padding-top: var(--tc-space-1); }
.ui-anc__headline { color: var(--tc-text-secondary); font-size: var(--tc-font-size-lg); line-height: var(--tc-line-height-snug); }
.ui-anc__headline strong { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-strong); font-variant-numeric: tabular-nums; }
.ui-anc__subline { font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
.ui-anc__off { color: var(--tc-status-danger-fg); font-weight: var(--tc-font-weight-medium); }
/* ----- Chart ----- */
.ui-anc__figure { padding: 0 var(--tc-space-4) var(--tc-space-3); }
.ui-anc__chart { display: block; }
.ui-anc__caption { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--tc-space-1) var(--tc-space-3); margin-top: var(--tc-space-2); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-anc__summary { flex: 1 1 18em; }
.ui-anc__toggle { min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2) !important; border-radius: var(--tc-radius-md); color: var(--tc-accent-text) !important; font-size: var(--tc-font-size-sm); white-space: nowrap; }
.ui-anc__toggle[aria-pressed="true"] { background: var(--tc-fill-subtle); }
.ui-anc__table { width: 100%; border-collapse: collapse; font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; }
.ui-anc__table th, .ui-anc__table td { padding: var(--tc-space-1-5) var(--tc-space-2); border-bottom: var(--tc-hairline) solid var(--tc-divider); text-align: left; }
.ui-anc__table thead th { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); }
.ui-anc__table tbody th { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-anc__table .ui-anc__num { text-align: right; }
/* ----- Causes, evidence, where it clusters ----- */
.ui-anc__section { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-anc__sub { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-anc__causes { display: grid; gap: var(--tc-space-3); }
.ui-anc__cause { display: grid; gap: var(--tc-space-1); }
.ui-anc__cause-top { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--tc-space-1) var(--tc-space-2); }
.ui-anc__likely { padding: var(--tc-space-0-5) var(--tc-space-1-5); border-radius: var(--tc-radius-sm); background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); text-transform: uppercase; letter-spacing: var(--tc-tracking-caps); }
.ui-anc__cause-name { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-anc__cause-kind { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-anc__cause-share { margin-inline-start: auto; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
.ui-anc__pill { height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-pill-h); white-space: nowrap; }
.ui-anc__pill[data-confidence="high"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-anc__pill[data-confidence="medium"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-anc__pill[data-confidence="low"] { background: var(--tc-fill-subtle); color: var(--tc-text-secondary); }
.ui-anc__track { display: block; height: var(--tc-meter-h); border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); }
.ui-anc__fill { display: block; height: 100%; border-radius: inherit; background: var(--tc-status-danger-solid); }
.ui-anc__note { font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-anc__evidence { display: grid; margin: 0 calc(var(--tc-space-2-5) * -1); }
.ui-anc__ev { display: flex !important; align-items: center; justify-content: space-between; gap: var(--tc-space-3); width: 100%; min-height: var(--tc-control-h-sm); padding: var(--tc-space-2) var(--tc-space-2-5) !important; border-radius: var(--tc-radius-md); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-anc__ev:hover { background: var(--tc-fill-subtle); }
.ui-anc__ev-what { display: grid; min-width: 0; }
.ui-anc__ev-label { overflow: hidden; color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); text-overflow: ellipsis; white-space: nowrap; }
.ui-anc__ev-label[data-quote] { font-weight: var(--tc-font-weight-regular); white-space: normal; }
.ui-anc__ev-detail { overflow: hidden; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); text-overflow: ellipsis; white-space: nowrap; }
.ui-anc__ev-value { flex: none; color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-anc__chips { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); }
.ui-anc__chip { display: grid; grid-template-columns: auto auto; align-items: center; gap: var(--tc-space-0-5) var(--tc-space-2); min-width: 0; padding: var(--tc-space-1-5) var(--tc-space-2-5); border-radius: var(--tc-radius-md); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); font-size: var(--tc-font-size-sm); }
.ui-anc__chip-label { color: var(--tc-text-primary); }
.ui-anc__chip-share { color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-anc__chip-bar { grid-column: 1 / -1; height: var(--tc-meter-h); overflow: hidden; border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); }
.ui-anc__chip-bar span { display: block; height: 100%; background: var(--tc-status-danger-solid); }
/* ----- Actions and the confirmation ----- */
.ui-anc__actions { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-anc__buttons { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); }
.ui-anc__action[data-primary].tc-btn-sm, .ui-anc__go.tc-btn-sm { background: var(--tc-action-primary-bg); color: var(--tc-action-primary-fg); box-shadow: var(--tc-action-primary-shadow); }
.ui-anc__action[data-primary].tc-btn-sm:hover, .ui-anc__go.tc-btn-sm:hover { background: var(--tc-action-primary-bg-hover); }
.ui-anc__go[data-tone="danger"].tc-btn-sm { background: var(--tc-action-danger-bg); color: var(--tc-action-danger-fg); box-shadow: none; }
.ui-anc__go[data-tone="danger"].tc-btn-sm:hover { background: var(--tc-action-danger-bg-hover); }
.ui-anc__confirm { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-status-danger-bg); color: var(--tc-text-secondary); }
.ui-anc__confirm-title { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-strong); }
.ui-anc__reverts { display: grid; gap: var(--tc-space-0-5); margin: 0; padding-inline-start: var(--tc-space-4); font-size: var(--tc-font-size-sm); }
.ui-anc__folded { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tc-space-2) var(--tc-space-3); }
.ui-anc__done { flex: 1 1 220px; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-anc__empty { padding: var(--tc-space-6) var(--tc-space-4) !important; color: var(--tc-text-muted); text-align: center; }
@container (max-width: 420px) {
  .ui-anc__cause-share { margin-inline-start: 0; flex-basis: 100%; }
}
@media (forced-colors: active) {
  .ui-anc__fill, .ui-anc__chip-bar span { background: CanvasText; }
  .ui-anc__status, .ui-anc__pill, .ui-anc__likely { border: 1px solid CanvasText; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="anc"] *, [data-ui="anc"] *::before, [data-ui="anc"] *::after { animation: none !important; transition: none !important; }
}
`;
}

if (!customElements.get("tc-anomaly-card")) customElements.define("tc-anomaly-card", TcAnomalyCard);

declare global {
  interface HTMLElementTagNameMap {
    "tc-anomaly-card": TcAnomalyCard;
  }
}
