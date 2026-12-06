import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import "./select";
import { cardCss, defaultToneWords, describeCondition, formatValue, mark, testCondition, toneCss, toneTag, type DecisionCase, type DecisionCondition, type DecisionField, type DecisionTone, type DecisionValue } from "./internal/decision-kit";

/*
 * <tc-decision-table> – a policy as rules: a column per input, an outcome column, a hit policy (first, unique,
 * collect) and how often each rule fired. Fill in a test case and the matching rule or rules light up, each cell marked
 * met or not, with a line that says why. It reads the rules itself and warns about rules that overlap (unique),
 * rules that can never fire (first) and cases no rule covers, with an example. With `editable`, drag a rule's handle
 * or press Alt+↑ / Alt+↓ on it to reorder.
 *
 *   <tc-decision-table .inputs=${inputs} .rules=${rules} hit-policy="first"></tc-decision-table>
 */

export type DecisionHitPolicy = "first" | "unique" | "collect";
export type DecisionRule = {
  id: string;
  /** A condition per input id; a missing or null one matches anything */
  when: Record<string, DecisionCondition | null | undefined>;
  outcome: { label: string; tone?: DecisionTone };
  /** How many times the rule fired */
  hits?: number;
  /** A line under the outcome */
  note?: string;
};
export type DecisionTableWarning = { kind: "overlap" | "unreachable" | "gap"; rules: string[]; example?: DecisionCase };
export type DecisionTableTestCaseChange = { testCase: DecisionCase | null };
export type DecisionTableRulesChange = { rules: DecisionRule[]; id: string; from: number; to: number };
export type DecisionTableLabels = Record<DecisionTone | "rule" | "hits" | "any" | "test" | "clear" | "noMatch" | "matches" | "misses" | "unknown" | "wins" | "uniqueClash" | "overlap" | "unreachable" | "gap" | "move" | "moved" | "warnings" | "yes" | "no" | "choose" | DecisionHitPolicy, string>;
export const defaultDecisionTableLabels: DecisionTableLabels = {
  ...defaultToneWords,
  rule: "Rule",
  hits: "Hits",
  any: "any",
  test: "Test a case",
  clear: "Clear",
  noMatch: "No rule matches this case",
  matches: "met",
  misses: "not met",
  unknown: "no value",
  wins: "matches, but an earlier rule wins",
  uniqueClash: "More than one rule matches – a unique table needs exactly one",
  overlap: "overlap: one case can match both",
  unreachable: "can never fire – rules above it catch every case it would",
  gap: "No rule covers",
  move: "Move rule",
  moved: "moved to position",
  warnings: "Warnings",
  yes: "Yes",
  no: "No",
  choose: "No value",
  first: "First match",
  unique: "Unique",
  collect: "Collect",
};

type Cell = boolean | null;
type Match = { cells: Cell[]; state: "hit" | "miss" | "unknown" };

/** How a rule fares on a case: per input, met / not met / no value; and overall */
function matchRule(rule: DecisionRule, inputs: readonly DecisionField[], c: DecisionCase): Match {
  const cells = inputs.map((f) => {
    const cond = rule.when[f.id];
    return cond ? testCondition(cond, c[f.id]) : true;
  });
  return { cells, state: cells.includes(false) ? "miss" : cells.includes(null) ? "unknown" : "hit" };
}

/** The values worth trying for one input: each boundary, between them and either side; each option; each value named */
function samples(f: DecisionField, rules: readonly DecisionRule[]): DecisionValue[] {
  const conds = rules.map((r) => r.when[f.id]).filter((c): c is DecisionCondition => !!c);
  const values = conds.flatMap((c) => (Array.isArray(c.value) ? c.value : [c.value]));
  if (f.type === "boolean") return [true, false];
  if (f.type === "number" || (values.length && values.every((v) => typeof v === "number"))) {
    const b = [...new Set(values.map(Number).filter((n) => !Number.isNaN(n)))].sort((x, y) => x - y);
    if (!b.length) return [0];
    const out = [b[0] - 1];
    b.forEach((n, i) => out.push(n, i + 1 < b.length ? (n + b[i + 1]) / 2 : n + 1));
    return out;
  }
  const opts = [...new Set([...(f.options ?? []), ...values.map(String)])];
  // With no fixed options, something no rule names stands for "anything else"
  return f.options?.length ? opts : [...opts, "\u0000"];
}

const MAX_CASES = 5000;

/** Reads the rules: overlaps (unique), rules that can't fire (first), and a case no rule covers */
export function analyseDecisionTable(inputs: readonly DecisionField[], rules: readonly DecisionRule[], hitPolicy: DecisionHitPolicy): DecisionTableWarning[] {
  if (!rules.length || !inputs.length) return [];
  const axes = inputs.map((f) => samples(f, rules));
  if (axes.reduce((n, a) => n * a.length, 1) > MAX_CASES) return [];
  const out: DecisionTableWarning[] = [];
  const pairs = new Set<string>();
  const fires = new Set<string>();
  let gap: DecisionCase | undefined;
  const at = inputs.map(() => 0);
  for (;;) {
    const c: DecisionCase = Object.fromEntries(inputs.map((f, i) => [f.id, axes[i][at[i]]]));
    const hit = rules.filter((r) => matchRule(r, inputs, c).state === "hit");
    if (!hit.length) gap ??= c;
    else fires.add(hit[0].id);
    for (let i = 0; i < hit.length; i++) for (let j = i + 1; j < hit.length; j++) pairs.add(`${hit[i].id}\n${hit[j].id}`);
    let k = 0;
    while (k < at.length && ++at[k] === axes[k].length) at[k++] = 0;
    if (k === at.length) break;
  }
  if (hitPolicy === "unique") for (const p of pairs) out.push({ kind: "overlap", rules: p.split("\n") });
  if (hitPolicy === "first") for (const r of rules) if (!fires.has(r.id)) out.push({ kind: "unreachable", rules: [r.id] });
  if (gap) out.push({ kind: "gap", rules: [], example: gap });
  return out;
}

/* After Lucide: table-properties, grip-vertical, check, x, minus, triangle-alert (ISC licence) */
const headIcon = svg`<path d="M15 3v18"></path><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M21 9H3"></path><path d="M21 15H3"></path>`;
const grip = svg`<circle cx="9" cy="6" r="1"></circle><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="18" r="1"></circle><circle cx="15" cy="6" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="18" r="1"></circle>`;
const CELL_GLYPH = { met: svg`<path d="M20 6 9 17l-5-5"></path>`, miss: svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`, unknown: svg`<path d="M5 12h14"></path>` };
const warn = svg`<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>`;

/**
 * A policy as rules: condition columns, an outcome, a hit policy and hit counts; test a case, see what matches and why, and get warned about overlaps, dead rules and gaps.
 * @tag tc-decision-table
 * @fires tc-test-case-change - A test value was changed or cleared ({ testCase }: DecisionTableTestCaseChange); cancelable – prevented, `testCase` stays as it was
 * @fires tc-rules-change - A rule was moved, with `editable` ({ rules, id, from, to }: DecisionTableRulesChange); cancelable – prevented, `rules` stays as it was
 */
export class TcDecisionTable extends TcElement {
  static override ui = "dtab";

  /** The heading; empty leaves the header out */
  @property() accessor heading = "Decision table";
  /** Small text under the heading – the policy and its version */
  @property() accessor description = "";
  /** The inputs a case has, one condition column each */
  @property({ attribute: false }) accessor inputs: DecisionField[] = [];
  /** The rules, in order */
  @property({ attribute: false }) accessor rules: DecisionRule[] = [];
  /** "first": the first rule that matches wins; "unique": exactly one may match; "collect": every match counts */
  @property({ attribute: "hit-policy" }) accessor hitPolicy: DecisionHitPolicy = "first";
  /** The case being tested: a value per input id; null tests nothing */
  @property({ attribute: false }) accessor testCase: DecisionCase | null = null;
  /** The outcome column's heading */
  @property({ attribute: "output-label" }) accessor outputLabel = "Outcome";
  /** Rules can be reordered */
  @property({ type: Boolean }) accessor editable = false;
  /** Leaves out the test fields */
  @property({ type: Boolean, attribute: "hide-test" }) accessor hideTest = false;
  /** Locale for numbers and money; the page's by default */
  @property() accessor locale: string | undefined = undefined;
  /** Renames the words it uses */
  @property({ attribute: false }) accessor labels: Partial<DecisionTableLabels> = {};

  @state() private accessor active: string | null = null;
  @state() private accessor dragging: { id: string; to: number } | null = null;
  @state() private accessor message = "";
  private warnings: DecisionTableWarning[] = [];
  private fit: Match[] = [];

  private get words() {
    return { ...defaultDecisionTableLabels, ...this.labels };
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("inputs") || changed.has("rules") || changed.has("hitPolicy")) this.warnings = analyseDecisionTable(this.inputs, this.rules, this.hitPolicy);
    const c = this.testCase;
    this.fit = c ? this.rules.map((r) => matchRule(r, this.inputs, c)) : [];
    if (!this.rules.some((r) => r.id === this.active)) this.active = this.rules[0]?.id ?? null;
  }

  /** The indexes of the rules that count for the test case, by the hit policy */
  private winners(): number[] {
    const hit = this.fit.flatMap((m, i) => (m.state === "hit" ? [i] : []));
    return this.hitPolicy === "first" ? hit.slice(0, 1) : hit;
  }

  private setTestCase(testCase: DecisionCase | null) {
    if (this.emit<DecisionTableTestCaseChange>("tc-test-case-change", { testCase }, { cancelable: true })) {
      this.testCase = testCase;
      void this.updateComplete.then(() => (this.message = this.resultText()));
    } else this.requestUpdate();
  }

  private setValue(f: DecisionField, raw: string) {
    let v: DecisionValue | null = raw;
    if (raw === "") v = null;
    else if (f.type === "number") v = Number.isNaN(Number(raw)) ? null : Number(raw);
    else if (f.type === "boolean") v = raw === "true";
    const next = { ...this.testCase, [f.id]: v };
    this.setTestCase(Object.values(next).some((x) => x !== null && x !== undefined && x !== "") ? next : null);
  }

  private move(id: string, to: number) {
    const from = this.rules.findIndex((r) => r.id === id);
    if (from < 0 || to < 0 || to >= this.rules.length || to === from) return;
    const rules = [...this.rules];
    rules.splice(to, 0, ...rules.splice(from, 1));
    if (!this.emit<DecisionTableRulesChange>("tc-rules-change", { rules, id, from, to }, { cancelable: true })) return;
    this.rules = rules;
    this.message = `${this.words.rule} ${from + 1} ${this.words.moved} ${to + 1}`;
    void this.focusGrip(id);
  }

  private async focusGrip(id: string) {
    this.active = id;
    await this.updateComplete;
    this.querySelector<HTMLElement>(`.ui-dtab__grip[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  private onGripKey = (e: KeyboardEvent, i: number) => {
    const id = this.rules[i].id;
    const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (step && e.altKey) {
      e.preventDefault();
      return this.move(id, i + step);
    }
    const to = step ? i + step : e.key === "Home" ? 0 : e.key === "End" ? this.rules.length - 1 : -1;
    if (to < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (this.rules[to]) void this.focusGrip(this.rules[to].id);
  };

  /** Pointer drag on a handle: the rule follows to the row under the pointer, and lands on release */
  private onGripDown = (e: PointerEvent, id: string) => {
    if (e.button !== 0) return;
    const grip = e.currentTarget as HTMLElement;
    grip.setPointerCapture(e.pointerId);
    this.dragging = { id, to: this.rules.findIndex((r) => r.id === id) };
    const rows = [...this.querySelectorAll<HTMLElement>(".ui-dtab__row")];
    const over = (y: number) => {
      const i = rows.findIndex((r) => y < r.getBoundingClientRect().bottom);
      return i < 0 ? rows.length - 1 : i;
    };
    const moveTo = (ev: PointerEvent) => this.dragging && (this.dragging = { id, to: over(ev.clientY) });
    const end = (ev: PointerEvent) => {
      grip.removeEventListener("pointermove", moveTo);
      grip.removeEventListener("pointerup", end);
      grip.removeEventListener("pointercancel", end);
      const to = this.dragging?.to;
      this.dragging = null;
      if (ev.type === "pointerup" && to !== undefined) this.move(id, to);
    };
    grip.addEventListener("pointermove", moveTo);
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
  };

  private ruleName(id: string) {
    return `${this.words.rule} ${this.rules.findIndex((r) => r.id === id) + 1}`;
  }

  /** "Amount > $500, Department is Genomics" – what made a rule match */
  private reasons(rule: DecisionRule) {
    const parts = this.inputs.flatMap((f) => {
      const cond = rule.when[f.id];
      return cond ? [`${f.label} ${formatValue(this.testCase?.[f.id], f, this.locale)} ${describeCondition(cond, f, this.locale)}`] : [];
    });
    return parts.join(", ");
  }

  private resultText() {
    const w = this.words;
    if (!this.testCase) return "";
    const wins = this.winners();
    if (!wins.length) return w.noMatch;
    if (this.hitPolicy === "unique" && wins.length > 1) return `${w.uniqueClash}: ${wins.map((i) => i + 1).join(", ")}`;
    return wins.map((i) => `${w.rule} ${i + 1} → ${this.rules[i].outcome.label}${this.reasons(this.rules[i]) ? ` (${this.reasons(this.rules[i])})` : ""}`).join("; ");
  }

  private exampleText(c: DecisionCase) {
    return this.inputs
      .filter((f) => c[f.id] !== "\u0000")
      .map((f) => `${f.label} = ${formatValue(c[f.id], f, this.locale)}`)
      .join(", ");
  }

  private warningText(x: DecisionTableWarning) {
    const w = this.words;
    if (x.kind === "gap") return `${w.gap}: ${x.example ? this.exampleText(x.example) || w.any : ""}`;
    if (x.kind === "overlap") return `${x.rules.map((id) => this.ruleName(id)).join(" & ")} ${w.overlap}`;
    return `${this.ruleName(x.rules[0])} ${w.unreachable}`;
  }

  private field(f: DecisionField) {
    const w = this.words;
    const v = this.testCase?.[f.id];
    const value = v === null || v === undefined ? "" : String(v);
    const options = f.type === "boolean" ? [{ value: "true", label: w.yes }, { value: "false", label: w.no }] : f.type === "enum" || f.options?.length ? (f.options ?? []).map((o) => ({ value: o, label: o })) : null;
    // <tc-select> labels itself; this element keeps the value, so a change the page turns down never shows
    if (options)
      return html`<tc-select
        class="ui-dtab__select"
        data-field=${f.id}
        .label=${f.label}
        label-visible
        .value=${value}
        .options=${[{ value: "", label: w.choose }, ...options]}
        @tc-value-change=${(e: CustomEvent<{ value: string }>) => {
          e.stopPropagation();
          e.preventDefault();
          this.setValue(f, e.detail.value);
        }}
      ></tc-select>`;
    return html`<label class="ui-dtab__field">
      <span class="ui-dtab__field-label">${f.label}${f.currency || f.unit ? html` <span class="ui-dtab__unit">(${f.currency ?? f.unit})</span>` : nothing}</span>
      <input class="ui-dtab__input" data-field=${f.id} type=${f.type === "number" ? "number" : "text"} inputmode=${f.type === "number" ? "decimal" : "text"} .value=${live(value)} @change=${(e: Event) => this.setValue(f, (e.target as HTMLInputElement).value)} />
    </label>`;
  }

  private cell(rule: DecisionRule, f: DecisionField, i: number, m?: Match) {
    const w = this.words;
    const cond = rule.when[f.id];
    const met = m?.cells[i];
    const kind = met === undefined ? undefined : met === null ? "unknown" : met ? "met" : "miss";
    return html`<td class="ui-dtab__cond" data-cell=${kind ?? "none"}>
      ${kind ? mark("dtab", CELL_GLYPH[kind]) : nothing}<span class=${cond ? "" : "ui-dtab__any"}>${cond ? describeCondition(cond, f, this.locale) : w.any}</span>${kind ? html`<span class="tc-sr-only">, ${kind === "met" ? w.matches : kind === "miss" ? w.misses : w.unknown}</span>` : nothing}
    </td>`;
  }

  private row(rule: DecisionRule, i: number, maxHits: number, wins: number[], flagged: Set<string>, showHits: boolean) {
    const w = this.words;
    const m = this.fit[i];
    const state = !m ? undefined : wins.includes(i) ? "win" : m.state === "hit" ? "shadowed" : m.state;
    const nf = new Intl.NumberFormat(this.locale);
    return html`<tr class="ui-dtab__row" data-id=${rule.id} data-state=${state ?? "none"} ?data-drop=${this.dragging?.to === i && this.dragging.id !== rule.id} ?data-dragging=${this.dragging?.id === rule.id}>
      <th class="ui-dtab__num" scope="row">
        ${this.editable
          ? html`<button
              type="button"
              class="ui-dtab__grip"
              data-id=${rule.id}
              tabindex=${rule.id === this.active ? 0 : -1}
              aria-label="${w.move} ${i + 1}"
              aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
              @keydown=${(e: KeyboardEvent) => this.onGripKey(e, i)}
              @pointerdown=${(e: PointerEvent) => this.onGripDown(e, rule.id)}
              @focus=${() => (this.active = rule.id)}
            >
              ${mark("dtab", grip)}<span aria-hidden="true">${i + 1}</span>
            </button>`
          : html`<span class="tc-sr-only">${w.rule} </span>${i + 1}`}
        ${flagged.has(rule.id) ? html`<span class="ui-dtab__flag" title=${w.warnings}>${mark("dtab", warn)}<span class="tc-sr-only">, ${w.warnings}</span></span>` : nothing}
      </th>
      ${this.inputs.map((f, k) => this.cell(rule, f, k, m))}
      <td class="ui-dtab__out">
        ${toneTag("dtab", rule.outcome.tone ?? "neutral", rule.outcome.label)}
        ${state === "shadowed" ? html`<span class="ui-dtab__note">${w.wins}</span>` : rule.note ? html`<span class="ui-dtab__note">${rule.note}</span>` : nothing}
      </td>
      ${showHits
        ? html`<td class="ui-dtab__hits">
            <span>${rule.hits === undefined ? "–" : nf.format(rule.hits)}</span>
            <span class="ui-dtab__bar" aria-hidden="true"><span style=${styleMap({ width: `${maxHits ? ((rule.hits ?? 0) / maxHits) * 100 : 0}%` })}></span></span>
          </td>`
        : nothing}
    </tr>`;
  }

  private result() {
    const w = this.words;
    if (!this.testCase) return nothing;
    const wins = this.winners();
    const clash = this.hitPolicy === "unique" && wins.length > 1;
    if (!wins.length || clash)
      return html`<p class="ui-dtab__result" data-kind="warn">${mark("dtab", warn)}<span>${clash ? `${w.uniqueClash}: ${wins.map((i) => `${w.rule} ${i + 1}`).join(", ")}` : w.noMatch}</span></p>`;
    return html`<ul class="ui-dtab__results">
      ${wins.map((i) => {
        const r = this.rules[i];
        return html`<li class="ui-dtab__result">${toneTag("dtab", r.outcome.tone ?? "neutral", r.outcome.label)}<span><strong>${w.rule} ${i + 1}</strong>${this.reasons(r) ? html` · ${this.reasons(r)}` : nothing}</span></li>`;
      })}
    </ul>`;
  }

  protected override render() {
    const w = this.words;
    const policy = w[this.hitPolicy];
    const showHits = this.rules.some((r) => r.hits !== undefined);
    const maxHits = Math.max(0, ...this.rules.map((r) => r.hits ?? 0));
    const wins = this.winners();
    const flagged = new Set(this.warnings.flatMap((x) => x.rules));
    return html`${this.heading ? cardHead({ icon: headIcon, title: this.heading, subtitle: this.description, aside: html`<span class="ui-dtab__policy">${policy}</span>` }) : nothing}
      <div class="ui-dtab__scroll">
        <table class="ui-dtab__table">
          <caption class="tc-sr-only">${this.heading} · ${policy}</caption>
          <thead>
            <tr>
              <th scope="col" class="ui-dtab__num"><span class="tc-sr-only">${w.rule}</span><span aria-hidden="true">#</span></th>
              ${this.inputs.map((f) => html`<th scope="col">${f.label}</th>`)}
              <th scope="col" class="ui-dtab__out-head">${this.outputLabel}</th>
              ${showHits ? html`<th scope="col" class="ui-dtab__hits">${w.hits}</th>` : nothing}
            </tr>
          </thead>
          <tbody>
            ${this.rules.map((r, i) => this.row(r, i, maxHits, wins, flagged, showHits))}
          </tbody>
        </table>
      </div>
      ${this.warnings.length
        ? html`<section class="ui-dtab__warnings" aria-label=${w.warnings}>
            <ul>${this.warnings.map((x) => html`<li class="ui-dtab__warning" data-kind=${x.kind}>${mark("dtab", warn)}<span>${this.warningText(x)}</span></li>`)}</ul>
          </section>`
        : nothing}
      ${this.hideTest || !this.inputs.length
        ? nothing
        : html`<section class="ui-dtab__test" aria-label=${w.test}>
            <div class="ui-dtab__test-head">
              <span class="ui-dtab__caption">${w.test}</span>
              ${this.testCase ? html`<button type="button" class="tc-btn-sm" @click=${() => this.setTestCase(null)}>${w.clear}</button>` : nothing}
            </div>
            <div class="ui-dtab__fields">${this.inputs.map((f) => this.field(f))}</div>
            ${this.result()}
          </section>`}
      <span class="tc-sr-only" role="status">${this.message}</span>`;
  }

  static override css = /* css */ `
${cardCss("dtab")}
${toneCss("dtab")}
.ui-dtab__policy { padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fill-default); color: var(--tc-text-secondary); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-pill-h); white-space: nowrap; }
.ui-dtab__scroll { overflow-x: auto; overscroll-behavior-x: contain; }
.ui-dtab__table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.ui-dtab__table th, .ui-dtab__table td { padding: var(--tc-space-2) var(--tc-space-3); border-bottom: var(--tc-divider); text-align: left; vertical-align: middle; }
.ui-dtab__table thead th { color: var(--tc-caption-color); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); white-space: nowrap; }
.ui-dtab__table thead .ui-dtab__out-head { border-left: var(--tc-hairline) solid var(--tc-border-strong); }
.ui-dtab__table tbody tr:last-child > * { border-bottom: 0; }
.ui-dtab__num { width: 1%; color: var(--tc-text-muted); font-weight: var(--tc-font-weight-medium); white-space: nowrap; }
.ui-dtab__cond { white-space: nowrap; }
.ui-dtab__cond > .ui-dtab__mark { margin-right: var(--tc-space-1); vertical-align: -1px; }
.ui-dtab__cond[data-cell="met"] > .ui-dtab__mark { color: var(--tc-status-success-fg); }
.ui-dtab__cond[data-cell="miss"] > .ui-dtab__mark { color: var(--tc-status-danger-fg); }
.ui-dtab__cond[data-cell="unknown"] > .ui-dtab__mark { color: var(--tc-icon-muted); }
.ui-dtab__any { color: var(--tc-text-muted); }
.ui-dtab__out { border-left: var(--tc-hairline) solid var(--tc-border-strong); }
.ui-dtab__out > .ui-dtab__tag { vertical-align: middle; }
.ui-dtab__note { display: block; margin-top: var(--tc-space-0-5); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-dtab__hits { width: 1%; text-align: right; white-space: nowrap; }
.ui-dtab__table td.ui-dtab__hits { display: table-cell; }
.ui-dtab__bar { display: block; width: 4rem; height: var(--tc-meter-h); margin-top: var(--tc-space-1); margin-left: auto; overflow: hidden; border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); }
.ui-dtab__bar > span { display: block; height: 100%; background: var(--tc-meter-fill); }
.ui-dtab__row { transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-dtab__row[data-state="miss"] { color: var(--tc-text-secondary); }
.ui-dtab__row[data-state="win"] { background: var(--tc-fill-selected); box-shadow: inset var(--tc-focus-ring-width) 0 0 var(--tc-accent); }
.ui-dtab__row[data-state="shadowed"] { background: var(--tc-fill-subtle); }
.ui-dtab__row[data-dragging] { opacity: 0.5; }
.ui-dtab__row[data-drop] > * { box-shadow: inset 0 var(--tc-focus-ring-width) 0 var(--tc-accent); }
.ui-dtab__grip { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); margin: calc(-1 * var(--tc-space-1)) 0; padding: 0 var(--tc-space-1); border: 0; border-radius: var(--tc-control-radius-sm); background: none; color: inherit; font: inherit; cursor: grab; touch-action: none; }
.ui-dtab__grip:hover { background: var(--tc-fill-default); }
.ui-dtab__grip:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-dtab__grip > .ui-dtab__mark { color: var(--tc-icon-muted); }
.ui-dtab__flag { display: inline-flex; margin-left: var(--tc-space-1); color: var(--tc-status-warning-fg); vertical-align: -1px; }
.ui-dtab__warnings { padding: var(--tc-space-2) var(--tc-space-4); border-top: var(--tc-divider); background: var(--tc-status-warning-bg); }
.ui-dtab__warnings ul, .ui-dtab__results { display: grid; gap: var(--tc-space-1); margin: 0; padding: 0; list-style: none; }
.ui-dtab__warning, .ui-dtab__result { display: flex; align-items: flex-start; gap: var(--tc-space-2); margin: 0; line-height: var(--tc-line-height-snug); }
.ui-dtab__warning { color: var(--tc-status-warning-fg); font-size: var(--tc-font-size-sm); }
.ui-dtab__warning > .ui-dtab__mark, .ui-dtab__result > .ui-dtab__mark { margin-top: var(--tc-space-0-5); }
.ui-dtab__result[data-kind="warn"] { color: var(--tc-status-warning-fg); }
.ui-dtab__result strong { font-weight: var(--tc-font-weight-strong); }
.ui-dtab__test { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-4); border-top: var(--tc-divider); }
.ui-dtab__test-head { display: flex; align-items: center; justify-content: space-between; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); }
.ui-dtab__caption { color: var(--tc-caption-color); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); }
.ui-dtab__fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: var(--tc-space-2) var(--tc-space-3); }
.ui-dtab__select { min-width: 0; }
.ui-dtab__field { display: grid; gap: var(--tc-space-1); min-width: 0; }
.ui-dtab__field-label { color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); }
.ui-dtab__unit { color: var(--tc-text-muted); font-weight: inherit; }
.ui-dtab__input { width: 100%; min-width: 0; height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-space-2); border: 0; border-radius: var(--tc-control-radius-sm); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); color: var(--tc-text-primary); font: inherit; font-size: var(--tc-field-font-size); transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-dtab__input:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-dtab__input:focus-visible { outline: 0; box-shadow: var(--tc-field-shadow-focus); }
.ui-dtab__mark { color: currentColor; }
@media (forced-colors: active) { .ui-dtab__row[data-state="win"] { outline: 2px solid Highlight; outline-offset: -2px; } }
@media (prefers-reduced-motion: reduce) { [data-ui="dtab"] *, [data-ui="dtab"] *::before, [data-ui="dtab"] *::after { transition: none !important; } }
`;
}

if (!customElements.get("tc-decision-table")) customElements.define("tc-decision-table", TcDecisionTable);
declare global {
  interface HTMLElementTagNameMap {
    "tc-decision-table": TcDecisionTable;
  }
}
