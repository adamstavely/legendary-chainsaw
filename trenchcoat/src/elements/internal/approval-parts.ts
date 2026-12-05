import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import type { ApprovalArgSchema, ApprovalArgs, ApprovalArgsSchema, ApprovalConsequences, ApprovalDiff, ApprovalDiffLine, ApprovalEvidence, ApprovalScope } from "../approval-card";
import { safeUrl } from "./safe-url";

/*
 * tc-approval-card's own parts, kept out of the element module so it stays inside its size budget
 * (audit/shared-internals-adr.md): the diff and arguments code blocks (tc-approval-gates draws them too), the
 * arguments editor (a controller with its state), "If you approve / If you deny", the evidence chips, the "How long"
 * scope picker, the "Ask for changes" note and a timed approval's line. The markup keeps the element's `ui-ap` classes,
 * and the styles for the parts added here are at the end (approvalPartsCss), appended to the element's own.
 */

const p = "ui-ap";

/* Pencil, check, x, info and file-text: Lucide (ISC, lucide.dev) */
const smallIcon = (body: ReturnType<typeof svg>) => html`<svg class="ui-ap__mini" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
export const pencilIcon = smallIcon(svg`<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"></path><path d="m15 5 4 4"></path>`);
export const checkIcon = smallIcon(svg`<path d="M20 6 9 17l-5-5"></path>`);
export const crossIcon = smallIcon(svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`);
export const infoIcon = smallIcon(svg`<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path>`);
const fileIcon = smallIcon(svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 13H8"></path><path d="M16 17H8"></path>`);

/** One line of JSON with its keys, strings, numbers and true / false / null coloured */
const JSON_TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
function jsonLine(line: string) {
  const out: unknown[] = [];
  let at = 0;
  for (const m of line.matchAll(JSON_TOKEN)) {
    const i = m.index ?? 0;
    if (i > at) out.push(line.slice(at, i));
    const kind = m[1] ? (m[2] ? "p" : "s") : /^[tfn]/.test(m[0]) ? "k" : "n";
    out.push(html`<span class="ui-ap__t-${kind}">${m[1] ?? m[0]}</span>`);
    if (m[2]) out.push(m[2]);
    at = i + m[0].length;
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}
/** The arguments as indented JSON, or as text when they can't be (a cycle, a BigInt) */
export function argsText(args: unknown) {
  try {
    return JSON.stringify(args, null, 2) ?? String(args);
  } catch {
    return String(args);
  }
}
/** JSON for a value on one line, for the edited-arguments diff */
export const oneLine = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
};
/** Two argument values are the same, compared as JSON */
export const sameValue = (a: unknown, b: unknown) => a === b || oneLine(a) === oneLine(b);
/** Which field an argument gets: from the schema first, else from its value */
type FieldKind = "choice" | "boolean" | "number" | "integer" | "text" | "json";
function fieldKind(value: unknown, schema?: ApprovalArgSchema): FieldKind {
  if (schema?.enum?.length) return "choice";
  const t = schema?.type;
  if (t === "boolean" || (!t && typeof value === "boolean")) return "boolean";
  if (t === "integer") return "integer";
  if (t === "number" || (!t && typeof value === "number")) return "number";
  if (t === "string" || (!t && typeof value === "string")) return "text";
  return "json";
}

/**
 * A file change as a small unified diff: a heading with the path and the +/− counts, then the lines with a sign and
 * screen-reader words – never colour alone. Shared with tc-approval-gates, which adopts tc-approval-card's CSS
 */
export function renderApprovalDiff(diff: ApprovalDiff, label: string) {
  const added = diff.lines.filter((l) => l.kind === "add").length;
  const removed = diff.lines.filter((l) => l.kind === "remove").length;
  return html`<div class=${`${p}__code-sec`}>
    <div class="ui-ap__code-head">
      <span class="ui-ap__code-label">${label}</span>
      <code class="ui-ap__path">${diff.path}</code>
      <span class="ui-ap__stat"><span aria-hidden="true"><span class="ui-ap__plus">+${added}</span> <span class="ui-ap__minus">−${removed}</span></span><span class="tc-sr-only">${added} added, ${removed} removed</span></span>
    </div>
    <div class=${`${p}__code`} role="region" tabindex="0" aria-label=${`${label}: ${diff.path}`} data-kind="diff">
      <div class="ui-ap__lines">${diff.lines.map(
        (l) => html`<div class=${`${p}__line`} data-kind=${l.kind}><span class="ui-ap__sign" aria-hidden="true">${l.kind === "add" ? "+" : l.kind === "remove" ? "−" : " "}</span><span class="ui-ap__lc">${l.kind === "add"
          ? html`<span class="tc-sr-only">Added: </span>`
          : l.kind === "remove"
            ? html`<span class="tc-sr-only">Removed: </span>`
            : nothing}${l.text}</span></div>`,
      )}</div>
    </div>
  </div>`;
}

/** The call's arguments as a readable code block. Shared with tc-approval-gates */
export function renderApprovalArgs(args: ApprovalArgs, label: string) {
  return html`<div class="ui-ap__code-sec">
    <div class="ui-ap__code-head"><span class="ui-ap__code-label">${label}</span></div>
    <div class="ui-ap__code" role="region" tabindex="0" aria-label=${label} data-kind="args">
      <div class="ui-ap__lines">${argsText(args)
        .split("\n")
        .map((line) => html`<div class="ui-ap__line"><span class="ui-ap__lc">${jsonLine(line)}</span></div>`)}</div>
    </div>
  </div>`;
}

/** If you approve / If you deny, side by side */
export function renderConsequences(c: ApprovalConsequences | undefined, ifApprove: string, ifDeny: string) {
  if (!c?.approve && !c?.deny) return nothing;
  return html`<div class="ui-ap__outcomes">
    ${c.approve
      ? html`<div class="ui-ap__outcome" data-kind="approve"><span class="ui-ap__outcome-label">${checkIcon}${ifApprove}</span><p class="ui-ap__outcome-text">${c.approve}</p></div>`
      : nothing}
    ${c.deny
      ? html`<div class="ui-ap__outcome" data-kind="deny"><span class="ui-ap__outcome-label">${crossIcon}${ifDeny}</span><p class="ui-ap__outcome-text">${c.deny}</p></div>`
      : nothing}
  </div>`;
}

/** The sources as chips: links with `href`, else buttons that call `select` */
export function renderEvidence(items: ApprovalEvidence[] | undefined, label: string, id: string, select: (evidence: ApprovalEvidence, index: number) => void) {
  if (!items?.length) return nothing;
  return html`<div class="ui-ap__evidence">
    <span class="ui-ap__evidence-label" id=${id}>${label}</span>
    <ul class="ui-ap__chips" aria-labelledby=${id}>
      ${items.map((ev, index) => {
        const inner = html`${fileIcon}<span class="ui-ap__chip-label">${ev.label}</span>${ev.detail ? html`<span class="ui-ap__chip-detail">${ev.detail}</span>` : nothing}`;
        return html`<li>${safeUrl(ev.href)
          ? html`<a class="ui-ap__chip" href=${ifDefined(safeUrl(ev.href))} target="_blank" rel="noopener noreferrer">${inner}</a>`
          : html`<button type="button" class="ui-ap__chip" @click=${() => select(ev, index)}>${inner}</button>`}</li>`;
      })}
    </ul>
  </div>`;
}

/** What the arguments editor reads from the card on each use */
export type ArgsEditorContext = {
  args: ApprovalArgs | undefined;
  schema: ApprovalArgsSchema | undefined;
  busy: boolean;
  uid: string;
  argsLabel: string;
  editLabel: string;
  doneLabel: string;
  resetLabel: string;
  changesLabel: string;
  /** Says something in the card's status region */
  say: (text: string) => void;
};

/**
 * The arguments with Edit: the code block, or a field per argument while editing – text, number, a yes / no box, a
 * choice from the schema, JSON for anything else – and the changes as a diff under it
 */
export class ApprovalArgsEditor implements ReactiveController {
  /** Editing the arguments */
  editing = false;
  /** Changed arguments, by key – the rest are as `args` has them */
  edits: Record<string, unknown> = {};
  /** What's typed in a field that doesn't read back yet, by key */
  drafts: Record<string, string> = {};

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly ctx: () => ArgsEditorContext,
  ) {
    host.addController(this);
  }
  hostConnected() {}

  /** The arguments as they'd be approved now */
  get value(): ApprovalArgs | undefined {
    const args = this.ctx().args;
    return args ? { ...args, ...this.edits } : undefined;
  }
  /** Some argument differs from `args` */
  get edited() {
    const args = this.ctx().args;
    return !!args && Object.entries(this.edits).some(([k, v]) => !sameValue(v, args[k]));
  }
  get invalid() {
    return Object.keys(this.drafts).length > 0;
  }
  /** Forgets every change (new arguments; `close` also leaves the editor) – inside an update, so it asks for none */
  clear(close = true) {
    if (close) this.editing = false;
    this.edits = {};
    this.drafts = {};
  }
  /** Renders, then focuses */
  private focus(selector: string) {
    this.host.requestUpdate();
    void this.host.updateComplete.then(() => this.host.querySelector<HTMLElement>(selector)?.focus());
  }
  /** A field that doesn't parse holds the approval back: say which, open the editor and go to it. False when all is well */
  holdInvalid() {
    if (!this.invalid) return false;
    this.editing = true;
    this.ctx().say(`Fix ${Object.keys(this.drafts)[0]} before approving: it isn't valid JSON.`);
    this.focus('.ui-ap__argfield[aria-invalid="true"]');
    this.host.requestUpdate();
    return true;
  }
  private toggle() {
    if (this.ctx().busy) return;
    this.editing = !this.editing;
    if (this.editing) this.focus(".ui-ap__argfield");
    this.host.requestUpdate();
  }
  private reset() {
    if (this.ctx().busy) return;
    this.edits = {};
    this.drafts = {};
    this.ctx().say("Arguments put back as the agent asked");
    this.focus(this.editing ? ".ui-ap__argfield" : ".ui-ap__args-edit");
    this.host.requestUpdate();
  }
  private set(key: string, value: unknown) {
    const { [key]: _, ...drafts } = this.drafts;
    this.drafts = drafts;
    const edits = { ...this.edits };
    if (sameValue(value, this.ctx().args?.[key])) delete edits[key];
    else edits[key] = value;
    this.edits = edits;
  }
  private input(key: string, kind: FieldKind, field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, schema?: ApprovalArgSchema) {
    const n = field.value.trim() === "" ? NaN : Number(field.value);
    if (kind === "boolean") this.set(key, (field as HTMLInputElement).checked);
    else if (kind === "choice") this.set(key, schema?.enum?.find((c) => String(c) === field.value) ?? field.value);
    else if (kind === "text") this.set(key, field.value);
    else if ((kind === "number" || kind === "integer") && Number.isFinite(n) && (kind === "number" || Number.isInteger(n))) this.set(key, n);
    else if (kind === "json") {
      try {
        this.set(key, JSON.parse(field.value));
      } catch {
        this.drafts = { ...this.drafts, [key]: field.value };
      }
    } else this.drafts = { ...this.drafts, [key]: field.value };
    this.host.requestUpdate();
  }
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.isComposing) return;
    // Escape leaves the editor, keeping the changes – it never denies from inside it
    e.preventDefault();
    e.stopPropagation();
    this.editing = false;
    this.focus(".ui-ap__args-edit");
    this.host.requestUpdate();
  };

  render(args: ApprovalArgs, leaving: boolean) {
    const c = this.ctx();
    const editing = this.editing;
    const shown = this.value ?? args;
    const edited = this.edited;
    const formId = `${c.uid}-argform`;
    const tools = html`<div class=${`${p}__args-tools`}>
      <button
        type="button"
        class="ui-ap__btn ui-ap__btn--ghost ui-ap__args-toggle ui-ap__args-edit"
        aria-expanded=${editing ? "true" : "false"}
        aria-controls=${ifDefined(leaving || !editing ? undefined : formId)}
        aria-disabled=${ifDefined(c.busy ? "true" : undefined)}
        @click=${() => this.toggle()}
      >${editing ? checkIcon : pencilIcon}${editing ? c.doneLabel : c.editLabel}<span class="tc-sr-only"> ${c.argsLabel.toLowerCase()}</span></button>
      ${edited || this.invalid
        ? html`<button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__args-toggle ui-ap__args-reset" aria-disabled=${ifDefined(c.busy ? "true" : undefined)} @click=${() => this.reset()}>${c.resetLabel}</button>`
        : nothing}
    </div>`;
    const diff = edited ? this.renderDiff(args, c) : nothing;
    if (!editing) return html`${renderApprovalArgs(shown, c.argsLabel)}${tools}${diff}`;
    const props = c.schema?.properties ?? {};
    const required = new Set(c.schema?.required ?? []);
    return html`<div class="ui-ap__code-sec">
        <div class="ui-ap__code-head"><span class="ui-ap__code-label" id=${`${formId}-label`}>${c.argsLabel}</span></div>
        <div class=${`${p}__argform`} id=${ifDefined(leaving ? undefined : formId)} role="group" aria-labelledby=${`${formId}-label`} @keydown=${this.onKey}>
          ${Object.keys(args).map((key) => {
            const schema = props[key];
            const value = shown[key];
            const kind = fieldKind(args[key], schema);
            const id = `${formId}-${key}`;
            const changed = key in this.edits && !sameValue(this.edits[key], args[key]);
            const draft = this.drafts[key];
            const invalid = draft !== undefined;
            const hint = schema?.description;
            const describedBy = [invalid ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
            const label = schema?.title ?? key;
            const onInput = (e: Event) => this.input(key, kind, e.target as HTMLInputElement, schema);
            let field: unknown;
            if (kind === "boolean")
              field = html`<input id=${id} class="ui-ap__argfield ui-ap__argcheck" type="checkbox" .checked=${live(value === true)} ?disabled=${c.busy} aria-describedby=${ifDefined(describedBy)} @change=${onInput} />`;
            else if (kind === "choice")
              field = html`<select id=${id} class="ui-ap__argfield ui-ap__arg" ?disabled=${c.busy} aria-describedby=${ifDefined(describedBy)} @change=${onInput}>
                ${schema!.enum!.map((o) => html`<option value=${String(o)} ?selected=${sameValue(o, value)}>${String(o)}</option>`)}
              </select>`;
            else if (kind === "json" || (kind === "text" && typeof value === "string" && (value.includes("\n") || value.length > 60)))
              field = html`<textarea
                id=${id}
                class="ui-ap__argfield ui-ap__arg ui-ap__argarea"
                rows=${kind === "json" ? 3 : 2}
                spellcheck=${kind === "json" ? "false" : "true"}
                ?disabled=${c.busy}
                aria-invalid=${invalid ? "true" : "false"}
                aria-describedby=${ifDefined(describedBy)}
                .value=${live(draft ?? (kind === "json" ? argsText(value) : String(value ?? "")))}
                @input=${onInput}
              ></textarea>`;
            else
              field = html`<input
                id=${id}
                class="ui-ap__argfield ui-ap__arg"
                type=${kind === "text" ? "text" : "number"}
                .step=${kind === "integer" ? "1" : "any"}
                spellcheck="false"
                autocomplete="off"
                ?required=${required.has(key)}
                ?disabled=${c.busy}
                aria-invalid=${invalid ? "true" : "false"}
                aria-describedby=${ifDefined(describedBy)}
                .value=${live(draft ?? (value === undefined || value === null ? "" : String(value)))}
                @input=${onInput}
              />`;
            return html`<div class=${`${p}__argrow`} data-kind=${kind} ?data-edited=${changed} ?data-invalid=${invalid}>
              <label class="ui-ap__arglabel" for=${id}>${label}${label !== key ? html` <code class="ui-ap__argkey">${key}</code>` : nothing}</label>
              <div class="ui-ap__argctl">
                ${field}
                ${changed ? html`<span class="ui-ap__edited">Edited</span>` : nothing}
              </div>
              ${hint ? html`<p class="ui-ap__arghint" id=${`${id}-hint`}>${hint}</p>` : nothing}
              ${invalid ? html`<p class="ui-ap__argerror" id=${`${id}-error`}>${kind === "json" ? "Not valid JSON yet" : "Not a whole number"}</p>` : nothing}
            </div>`;
          })}
        </div>
      </div>
      ${tools}${diff}`;
  }

  /** The changed arguments as a small diff: the agent's value removed, the person's added */
  private renderDiff(args: ApprovalArgs, c: ArgsEditorContext) {
    const lines: ApprovalDiffLine[] = [];
    // In the arguments' own order, however they were edited
    for (const key of Object.keys(args)) {
      if (!(key in this.edits)) continue;
      const value = this.edits[key];
      if (sameValue(value, args[key])) continue;
      lines.push({ kind: "remove", text: `${key}: ${oneLine(args[key])}` }, { kind: "add", text: `${key}: ${oneLine(value)}` });
    }
    return lines.length ? html`<div class=${`${p}__argdiff`}>${renderApprovalDiff({ path: c.argsLabel.toLowerCase(), lines }, c.changesLabel)}</div>` : nothing;
  }
}

/* ---------- How long: once, for a while, always ---------- */

export const MINUTE = 60_000;
/** "1 hour", "2 hours", "30 min" */
export const span = (min: number) => (min % 60 === 0 ? `${min / 60} hour${min === 60 ? "" : "s"}` : `${min} min`);
/** "42 min left", "1 h 5 min left" */
export const timeLeft = (ms: number) => {
  const m = Math.max(0, Math.ceil(ms / MINUTE));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min ` : ""}left` : `${m} min left`;
};
/** The scopes on offer: "always" never for a high-risk action */
export const offeredScopes = (scopes: ApprovalScope[], highRisk: boolean) => scopes.filter((s) => !(s === "always" && highRisk));
export const scopeName = (s: ApprovalScope, duration: number) => (s === "once" ? "Just once" : s === "timed" ? span(duration) : "Always");

/** The "How long" radiogroup: one tab stop, ← → (and ↑ ↓) move and pick, wrapping round */
export function renderScopes(o: { offered: ApprovalScope[]; scope: ApprovalScope; duration: number; label: string; busy: boolean; hint: boolean; pick: (s: ApprovalScope) => void }) {
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = o.offered[(o.offered.indexOf(o.scope) + step + o.offered.length) % o.offered.length];
    o.pick(next);
    void Promise.resolve().then(() => (e.target as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-scope="${next}"]`)?.focus());
  };
  return html`<div class=${`${p}__scopes`} role="radiogroup" aria-label=${o.label}>
      ${o.offered.map(
        (s) => html`<button
          type="button"
          role="radio"
          class="ui-ap__scope"
          data-scope=${s}
          aria-checked=${s === o.scope ? "true" : "false"}
          aria-disabled=${ifDefined(o.busy ? "true" : undefined)}
          tabindex=${s === o.scope ? 0 : -1}
          @click=${() => o.pick(s)}
          @keydown=${onKey}
        >${scopeName(s, o.duration)}</button>`,
      )}
    </div>
    ${o.hint ? html`<p class="ui-ap__scope-hint">High-risk actions can't be allowed for always</p>` : nothing}`;
}

/** A timed approval's thin bar, draining until it runs out */
export const renderDrain = (share: number) =>
  html`<span class="ui-ap__drain" aria-hidden="true"><span style="transform: scaleX(${Math.max(0, Math.min(1, share))})"></span></span>`;

/* ---------- Ask for changes: a note before it's sent ---------- */

export function renderNote(o: { id: string; label: string; text: string; busy: boolean; cancelLabel: string; sendLabel: string; input: (text: string) => void; cancel: () => void; send: () => void }) {
  return html`<div class=${`${p}__note`}>
    <label class="ui-ap__note-label" for=${o.id}>${o.label}</label>
    <textarea
      class="ui-ap__note-field"
      id=${o.id}
      rows="2"
      .value=${live(o.text)}
      ?disabled=${o.busy}
      @input=${(e: Event) => o.input((e.target as HTMLTextAreaElement).value)}
      @keydown=${(e: KeyboardEvent) => {
        if (e.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          o.cancel();
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          // Sends the note – not the card's ⌘↵ Approve
          e.preventDefault();
          o.send();
        }
      }}
    ></textarea>
    <div class="ui-ap__note-actions">
      <button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__note-cancel" @click=${o.cancel}>${o.cancelLabel}</button>
      <button type="button" class="ui-ap__btn ui-ap__btn--primary ui-ap__send" aria-disabled=${ifDefined(o.busy || !o.text.trim() ? "true" : undefined)} @click=${o.send}>${o.sendLabel}</button>
    </div>
  </div>`;
}

/** "Coder", "CS" – an agent's initials when it has no avatar */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

/**
 * The styles of the parts drawn here – why, consequences, the arguments editor, evidence, the diff and arguments
 * blocks, scopes, the note, the drain bar, the agent's name – appended after tc-approval-card's own, in this order
 */
export const approvalPartsCss = /* css */ `
/* ---------- Decision detail (optional): why, consequences, editable arguments, evidence ---------- */
.ui-ap__mini {
  width: 14px;
  height: 14px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__mini { stroke-width: 1.5; }
.ui-ap__why,
.ui-ap__evidence {
  display: grid;
  gap: var(--tc-space-1-5);
  margin-top: var(--tc-space-3-5);
}
.ui-ap__why-label,
.ui-ap__evidence-label,
.ui-ap__outcome-label {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  color: var(--tc-text-muted);
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
}
:where([data-look="standard"], [data-look="standard"] *):is(.ui-ap__why-label, .ui-ap__evidence-label, .ui-ap__outcome-label) { font-weight: var(--tc-font-weight-medium); }
.ui-ap__why-label > svg { color: var(--tc-icon-muted); }
.ui-ap__why-text {
  margin: 0;
  color: var(--tc-text-primary);
  line-height: var(--tc-line-height-snug);
}
/* If you approve / If you deny: two quiet panels side by side */
.ui-ap__outcomes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: var(--tc-space-2);
  margin-top: var(--tc-space-3-5);
}
.ui-ap__outcome {
  display: grid;
  align-content: start;
  gap: var(--tc-space-1);
  min-width: 0;
  padding: var(--tc-space-2-5) var(--tc-space-3);
  border-radius: var(--tc-radius-lg);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
}
:where([data-look="standard"], [data-look="standard"] *).ui-ap__outcome { background: var(--tc-fill-subtle); }
.ui-ap__outcome[data-kind="approve"] .ui-ap__outcome-label > svg { color: var(--tc-status-success-fg); }
.ui-ap__outcome[data-kind="deny"] .ui-ap__outcome-label > svg { color: var(--tc-status-danger-fg); }
.ui-ap__outcome-text {
  margin: 0;
  color: var(--tc-text-primary);
  line-height: var(--tc-line-height-snug);
}
/* Editable arguments: Edit and Reset under the block, a field per argument, and the changes as a diff */
.ui-ap__args-tools { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); }
.ui-ap__argform { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-2-5) var(--tc-space-3); border-radius: var(--tc-radius-lg); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-ap__argrow { display: grid; grid-template-columns: minmax(6rem, max-content) minmax(0, 1fr); align-items: center; column-gap: var(--tc-space-3); row-gap: var(--tc-space-1); }
.ui-ap__arglabel { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-ap__argkey { color: var(--tc-text-muted); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-xs); }
.ui-ap__argctl { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.ui-ap__argctl > .ui-ap__arg { flex: 1; }
.ui-ap__argarea { height: auto; padding: var(--tc-space-1-5) var(--tc-space-2); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-snug); resize: vertical; }
.ui-ap__argcheck { width: var(--tc-space-4); height: var(--tc-space-4); margin: 0; accent-color: var(--tc-accent); }
.ui-ap__arghint, .ui-ap__argerror { grid-column: 2; margin: 0; font-size: var(--tc-font-size-xs); }
.ui-ap__arghint { color: var(--tc-text-muted); }
.ui-ap__argerror { color: var(--tc-status-danger-fg); }
.ui-ap__argrow[data-invalid] .ui-ap__arg { box-shadow: inset 0 0 0 var(--tc-focus-ring-width) var(--tc-status-danger-fg); }
@container (max-width: 26rem) {
  .ui-ap__argrow { grid-template-columns: minmax(0, 1fr); }
  .ui-ap__arghint, .ui-ap__argerror { grid-column: 1; }
}
/* Edit arguments: the text details become fields */
.ui-ap__args-toggle {
  justify-self: start;
  height: var(--tc-control-h-sm);
  margin-left: calc(-1 * var(--tc-space-2));
  padding: 0 var(--tc-space-2);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-font-size-sm);
  gap: var(--tc-space-1-5);
}
.ui-ap__details[data-editing] { align-items: center; }
.ui-ap__details[data-editing] dd { overflow: visible; }
.ui-ap__arg {
  width: 100%;
  min-width: 0;
  height: var(--tc-control-h-sm);
  margin: 0;
  padding: 0 var(--tc-space-2);
  border: 0;
  border-radius: var(--tc-control-radius-sm);
  outline: 0;
  background: var(--tc-field-bg);
  box-shadow: var(--tc-field-shadow);
  color: var(--tc-text-primary);
  font: inherit;
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ap__arg:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-ap__arg:focus { box-shadow: var(--tc-field-shadow-focus); }
.ui-ap__detail[data-edited] dd {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2);
}
.ui-ap__edited {
  display: inline-flex;
  flex: none;
  align-items: center;
  height: var(--tc-pill-h);
  padding: 0 var(--tc-pill-px);
  border-radius: var(--tc-pill-radius);
  background: var(--tc-accent-subtle);
  color: var(--tc-accent-text);
  font-size: var(--tc-pill-font-size);
  font-weight: var(--tc-pill-font-weight);
  line-height: var(--tc-line-height-tight);
}
/* Evidence: chips that open the sources */
.ui-ap__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--tc-space-1-5);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ui-ap__chips > li { display: flex; min-width: 0; max-width: 100%; }
.ui-ap__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  min-width: 0;
  max-width: 100%;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-space-2-5) 0 var(--tc-space-2);
  border: 0;
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-fill-default);
  color: var(--tc-text-secondary);
  font: inherit;
  font-size: var(--tc-font-size-sm);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ap__chip:hover { background: var(--tc-fill-strong); color: var(--tc-text-primary); }
.ui-ap__chip:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-ap__chip > svg { color: var(--tc-icon-muted); }
.ui-ap__chip-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-ap__chip-detail { flex: none; color: var(--tc-text-muted); }
/* Diff and arguments: mono lines in a quiet box that scrolls – white on Standard's gray preview, a soft fill in Clean */
.ui-ap__code-sec {
  display: grid;
  gap: var(--tc-space-1-5);
  min-width: 0;
}
.ui-ap__code-head {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2);
  min-width: 0;
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
}
.ui-ap__code-label {
  flex: none;
  color: var(--tc-text-muted);
}
:where([data-look="standard"], [data-look="standard"] *).ui-ap__code-label { font-weight: var(--tc-font-weight-medium); }
.ui-ap__path {
  min-width: 0;
  overflow: hidden;
  color: var(--tc-text-primary);
  font-family: var(--tc-font-mono);
  font-size: var(--tc-font-size-sm);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__stat {
  flex: none;
  margin-left: auto;
  font-family: var(--tc-font-mono);
  font-variant-numeric: tabular-nums;
}
.ui-ap__plus { color: var(--tc-status-success-fg); }
.ui-ap__minus { color: var(--tc-status-danger-fg); }
.ui-ap__code {
  max-height: var(--tc-approval-card-code-max);
  overflow: auto;
  border-radius: var(--tc-radius-md);
  color: var(--tc-syntax-text);
  font-family: var(--tc-font-mono);
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-normal);
  letter-spacing: 0;
  tab-size: 2;
  overscroll-behavior: contain;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ap__code {
  background: var(--tc-surface-on-tray);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__code { background: var(--tc-fill-subtle); }
.ui-ap__code:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: var(--tc-focus-ring-offset);
}
.ui-ap__lines {
  display: grid;
  width: max-content;
  min-width: 100%;
  padding: var(--tc-space-2) 0;
}
.ui-ap__line { display: flex; min-width: 0; }
.ui-ap__sign {
  flex: none;
  width: 3ch;
  color: var(--tc-text-muted);
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
}
.ui-ap__lc {
  flex: 1;
  min-height: var(--tc-line-height-normal);
  padding: 0 var(--tc-space-3) 0 0;
  white-space: pre;
}
.ui-ap__code[data-kind="args"] .ui-ap__lc { padding-left: var(--tc-space-3); }
.ui-ap__line[data-kind="add"] { background: var(--tc-status-success-bg); }
.ui-ap__line[data-kind="remove"] { background: var(--tc-status-danger-bg); }
.ui-ap__line[data-kind="add"] .ui-ap__sign { color: var(--tc-status-success-fg); }
.ui-ap__line[data-kind="remove"] .ui-ap__sign { color: var(--tc-status-danger-fg); }
.ui-ap__t-p { color: var(--tc-syntax-property); }
.ui-ap__t-s { color: var(--tc-syntax-string); }
.ui-ap__t-n { color: var(--tc-syntax-number); }
.ui-ap__t-k { color: var(--tc-syntax-keyword); }
@media (forced-colors: active) {
  .ui-ap__code { border: 1px solid CanvasText; }
  .ui-ap__line[data-kind="add"] .ui-ap__sign,
  .ui-ap__line[data-kind="remove"] .ui-ap__sign { color: CanvasText; }
}
/* Narrow: an edited row is marked with a dot, so its field keeps the width (the word stays for screen readers) */
@container (max-width: 400px) {
  .ui-ap__edited { width: 6px; height: 6px; padding: 0; overflow: hidden; border-radius: 50%; background: var(--tc-accent); color: transparent; font-size: 0; }
}
.ui-ap__agent { color: var(--tc-text-secondary); font-weight: var(--tc-font-weight-medium); }
.ui-ap__avatar { display: grid; width: 100%; height: 100%; place-items: center; background: var(--tc-fill-default); color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); }
/* How long: a segmented track in Standard, separate chips in Clean */
.ui-ap__scopes { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); width: fit-content; max-width: 100%; margin-top: var(--tc-space-3-5); }
:where([data-look="standard"], [data-look="standard"] *).ui-ap__scopes { gap: 0; padding: var(--tc-space-0-5); border-radius: var(--tc-control-radius-md); background: var(--tc-fill-default); }
.ui-ap__scope { height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2-5); border: 0; border-radius: var(--tc-control-radius-sm); background: transparent; color: var(--tc-text-secondary); font: inherit; font-size: var(--tc-font-size-sm); white-space: nowrap; cursor: pointer; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-ap__scope { box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-ap__scope:hover { color: var(--tc-text-primary); }
.ui-ap__scope[aria-checked="true"] { background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ap__scope[aria-checked="true"] { background: var(--tc-accent-subtle); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-accent); color: var(--tc-accent-text); }
.ui-ap__scope:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-ap__scope-hint { margin: var(--tc-space-1-5) 0 0; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
/* Ask for changes: the note takes the buttons' place */
.ui-ap__note { display: grid; flex: 1 1 100%; gap: var(--tc-space-1-5); }
.ui-ap__note-label { color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
.ui-ap__note-field { width: 100%; min-height: var(--tc-control-h-lg); margin: 0; padding: var(--tc-space-2) var(--tc-space-2-5); border: 0; border-radius: var(--tc-field-radius); outline: 0; background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); color: var(--tc-text-primary); font: inherit; resize: vertical; }
.ui-ap__note-field:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-ap__note-field:focus { box-shadow: var(--tc-field-shadow-focus); }
.ui-ap__note-actions { display: flex; justify-content: flex-end; gap: var(--tc-space-1); }
.ui-ap__send[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
/* A timed approval: Revoke at the row's end, a thin bar draining under it */
.ui-ap__revoke { height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-font-size-sm); }
.ui-ap__drain { position: absolute; right: var(--tc-space-3-5); bottom: 0; left: var(--tc-space-3-5); height: var(--tc-hairline); overflow: hidden; background: var(--tc-divider); }
.ui-ap__drain > span { display: block; height: 100%; background: var(--tc-status-success-fg); transform-origin: left; }
.ui-ap__resolved[data-status="changes-requested"] .ui-ap__mark,
.ui-ap__resolved[data-expired] .ui-ap__mark { background: var(--tc-fill-default); color: var(--tc-text-muted); }
@media (forced-colors: active) {
  .ui-ap__scope[aria-checked="true"] { outline: var(--tc-focus-ring-width) solid Highlight; }
  .ui-ap__drain > span { background: CanvasText; }
}
`;
