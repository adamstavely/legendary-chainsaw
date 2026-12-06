import { html, svg, type TemplateResult } from "lit";

/*
 * The decision parts of <tc-decision-table>:
 *   · conditions on a case's fields – testing them, and saying them in words ("> $500", "is Genomics or Imaging")
 *   · outcome tags (approve / escalate / deny / neutral): a mark and a word, never colour alone
 */

/* ---------- Conditions ---------- */

export type DecisionValue = string | number | boolean;
export type DecisionOp = "=" | "!=" | ">" | ">=" | "<" | "<=" | "in" | "not-in" | "between";
/** A test on one field: `{ op: ">", value: 500 }`, `{ op: "in", value: ["Genomics", "Imaging"] }`, `{ op: "between", value: [100, 500] }` */
export type DecisionCondition = { op: DecisionOp; value: DecisionValue | DecisionValue[] };
/** A field a case has: its words, its kind, its options and how to show its values */
export type DecisionField = {
  id: string;
  label: string;
  type?: "number" | "text" | "enum" | "boolean";
  /** The choices of an enum field */
  options?: string[];
  /** Shows a number field's values as money in this currency ("USD") */
  currency?: string;
  /** A unit after a number ("days") */
  unit?: string;
};
/** One case: a value per field id; missing or null is unknown */
export type DecisionCase = Record<string, DecisionValue | null | undefined>;
export type DecisionTone = "approve" | "escalate" | "deny" | "neutral";

const list = (v: DecisionCondition["value"]) => (Array.isArray(v) ? v : [v]);
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

/** Whether a value passes a condition; null when the value is unknown */
export function testCondition(c: DecisionCondition, v: DecisionValue | null | undefined): boolean | null {
  if (v === null || v === undefined || v === "") return null;
  const [a, b] = list(c.value);
  const same = (x: DecisionValue) => (typeof x === "number" || typeof v === "number" ? num(x) === num(v) : String(x) === String(v));
  switch (c.op) {
    case "=":
      return same(a);
    case "!=":
      return !same(a);
    case ">":
      return num(v) > num(a);
    case ">=":
      return num(v) >= num(a);
    case "<":
      return num(v) < num(a);
    case "<=":
      return num(v) <= num(a);
    case "in":
      return list(c.value).some(same);
    case "not-in":
      return !list(c.value).some(same);
    case "between":
      return num(v) >= num(a) && num(v) <= num(b);
  }
}

/** A value in words: money, a unit, Yes / No */
export function formatValue(v: DecisionValue | null | undefined, field?: DecisionField, locale?: string): string {
  if (v === null || v === undefined || v === "") return "–";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number" || field?.type === "number") {
    const n = num(v);
    if (Number.isNaN(n)) return String(v);
    const text = field?.currency ? new Intl.NumberFormat(locale, { style: "currency", currency: field.currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n) : new Intl.NumberFormat(locale).format(n);
    return field?.unit ? `${text} ${field.unit}` : text;
  }
  return String(v);
}

const SIGN: Partial<Record<DecisionOp, string>> = { ">": ">", ">=": "≥", "<": "<", "<=": "≤" };

/** The condition without its field: "> $500", "is Genomics or Imaging", "between $100 and $500" */
export function describeCondition(c: DecisionCondition, field?: DecisionField, locale?: string): string {
  const f = (v: DecisionValue) => formatValue(v, field, locale);
  const values = list(c.value);
  const or = (vs: DecisionValue[]) => new Intl.ListFormat(locale ?? "en", { type: "disjunction" }).format(vs.map(f));
  const numeric = field?.type === "number" || typeof values[0] === "number";
  switch (c.op) {
    case "=":
      return numeric ? `= ${f(values[0])}` : `is ${f(values[0])}`;
    case "!=":
      return numeric ? `≠ ${f(values[0])}` : `isn't ${f(values[0])}`;
    case "in":
      return `is ${or(values)}`;
    case "not-in":
      return `isn't ${or(values)}`;
    case "between":
      return `between ${f(values[0])} and ${f(values[1])}`;
    default:
      return `${SIGN[c.op]} ${f(values[0])}`;
  }
}

/* ---------- Outcome tags ---------- */

/* After Lucide: check, arrow-up-right, x, circle (ISC licence) */
const TONE_GLYPH: Record<DecisionTone, TemplateResult> = {
  approve: svg`<path d="M20 6 9 17l-5-5"></path>`,
  escalate: svg`<path d="M7 17 17 7"></path><path d="M7 7h10v10"></path>`,
  deny: svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`,
  neutral: svg`<circle cx="12" cy="12" r="4"></circle>`,
};
export const defaultToneWords: Record<DecisionTone, string> = { approve: "Approve", escalate: "Escalate", deny: "Deny", neutral: "Outcome" };

/** A small glyph from a 24×24 stroked set, for marks next to words */
export const mark = (p: string, paths: TemplateResult) => html`<svg class="ui-${p}__mark" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

/** An outcome as a tag: a mark and a word; `glyph` swaps the tone's own mark */
export const toneTag = (p: string, tone: DecisionTone, word: string, glyph?: TemplateResult) => html`<span class="ui-${p}__tag" data-tone=${tone}>${mark(p, glyph ?? TONE_GLYPH[tone])}<span>${word}</span></span>`;

/** The tags' CSS, for an element whose prefix is `p` */
export const toneCss = (p: string) => /* css */ `
.ui-${p}__tag { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-none); white-space: nowrap; background: var(--tc-fill-default); color: var(--tc-text-secondary); }
.ui-${p}__tag[data-tone="approve"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-${p}__tag[data-tone="escalate"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-${p}__tag[data-tone="deny"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-${p}__mark { flex: none; width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
@media (forced-colors: active) { .ui-${p}__tag { border: 1px solid CanvasText; } }
`;

/** The card itself – Clean: one raised card, the header its first row */
export const cardCss = (p: string) => /* css */ `
[data-ui="${p}"] { box-sizing: border-box; display: block; min-width: 0; width: 100%; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); color: var(--tc-text-primary); font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); -webkit-font-smoothing: antialiased; }
[data-ui="${p}"] *, [data-ui="${p}"] *::before, [data-ui="${p}"] *::after { box-sizing: border-box; }
`;
