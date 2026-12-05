import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { ApprovalArgsEditor, approvalPartsCss, checkIcon, infoIcon, initials, MINUTE, offeredScopes, pencilIcon, renderApprovalArgs, renderConsequences, renderDrain, renderEvidence, renderNote, renderScopes, renderApprovalDiff, span, timeLeft } from "./internal/approval-parts";
import { ApprovalStack, approvalStackCss } from "./internal/approval-stack";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController, rescueFocus } from "./internal/controllers";

export { renderApprovalArgs, renderApprovalDiff } from "./internal/approval-parts";
export { defaultApprovalStackLabels } from "./internal/approval-stack";

/*
 * <tc-approval-card> – the Lit port of src/components/approval-card.tsx: an AI agent asks before it does something
 * consequential. A header with the action, a risk badge and a preview (recipients, key-value details), then "Always
 * allow this action" in a white card; Approve / Deny (⌘↵ / Esc) sit on the gray tray below it. An optional countdown
 * ("Expires in 0:42") sits quietly in the tray and pauses while you hover or focus the card (or the tab is hidden);
 * "Stop" turns it off. After a decision the tray footer folds away into a compact row.
 *
 *   <tc-approval-card heading="Send campaign email" risk="high" expires-in="45"></tc-approval-card>
 *
 * The host is the group (role="group"), named by the heading (by the resolved row once decided). Clean is one white
 * card: a risk tag, the preview as plain rows under a hairline, and – by default (actions="card") – a last row holding
 * "Always allow this action" and Deny / Approve; with actions="tray" the buttons sit on a gray tray below the card.
 *
 * Optional decision detail (all off unless set): `why`, `consequences`, `editableDetails`, `evidence`, `diff`, `args`
 * and `editableArgs` (internal/approval-parts.ts draws them). `agent` puts who asks in the header. `scopes` swaps
 * "Always allow" for "How long" – once, `duration` minutes, always – and a timed approval's row counts down with a
 * draining bar and Revoke. `allowChanges` adds "Ask for changes" with a note. `requests` turns the card into the stack
 * of one run's requests, the top one a card of its own (internal/approval-stack.ts).
 */

// The header icon: a shield with a check – a request to approve
const shieldIcon = svg`<path d="M12 3 5 5.8v5.4c0 4.3 2.9 8.2 7 9.8 4.1-1.6 7-5.5 7-9.8V5.8L12 3Z"></path><path d="m9.2 12.2 2 2 3.8-4"></path>`;

export type ApprovalStatus = "pending" | "approved" | "denied" | "changes-requested";
export type ApprovalRisk = "low" | "medium" | "high";
/** How long an approval holds: this once, `duration` minutes, or from now on */
export type ApprovalScope = "once" | "timed" | "always";
/** Who asks: an avatar or logo (cloned) – initials without one */
export type ApprovalAgent = { name: string; model?: string; avatar?: Element };
/** A key-value row of the preview: the value is text or an element (cloned) */
export type ApprovalDetail = {
  label: string;
  value: string | Element;
  /** With `editableDetails`: false keeps this row read-only. Element values are always read-only */
  editable?: boolean;
};
export type DenyReason = "user" | "timeout";
/** What happens either way, one sentence each */
export type ApprovalConsequences = { approve?: string; deny?: string };
/** A source the request rests on, shown as a chip: a link with `href`, else a button that fires tc-evidence-select */
export type ApprovalEvidence = {
  label: string;
  /** A quiet second part, e.g. "p. 4" or "2 h ago" */
  detail?: string;
  /** Opens in a new tab */
  href?: string;
};

/** One line of a file change: unchanged context, an added line or a removed one */
export type ApprovalDiffLine = { kind: "context" | "add" | "remove"; text: string };
/** A file change shown as a small unified diff */
export type ApprovalDiff = { path: string; lines: ApprovalDiffLine[] };
/** The call's arguments – any JSON-like value, shown as a readable code block */
export type ApprovalArgs = Record<string, unknown>;
/** What one argument may be, in JSON Schema's words: a type, a list of choices, a friendlier name */
export type ApprovalArgSchema = { type?: "string" | "number" | "integer" | "boolean" | "object" | "array"; enum?: (string | number | boolean)[]; title?: string; description?: string };
/** The arguments' schema – a JSON Schema object's `properties`, the subset the editor reads */
export type ApprovalArgsSchema = { properties?: Record<string, ApprovalArgSchema>; required?: string[] };

/** One request of an agent run, for `requests`: the card's own fields, plus where it stands */
export type ApprovalRequest = Pick<TcApprovalCard, "heading"> &
  Partial<Pick<TcApprovalCard, "risk" | "agent" | "why" | "details" | "diff" | "args" | "argsSchema" | "consequences" | "evidence">> & {
    id: string;
    status: ApprovalStatus;
    /** One line of context, e.g. what it changes */
    description?: string;
    /** What kind of request, e.g. "File change", "Command" */
    kind?: string;
    /** When it was asked, epoch ms */
    at?: number;
    /** The run's steps waiting on it */
    holds?: string[];
    /** It holds up the whole run */
    blocking?: boolean;
    /** When it was decided, epoch ms */
    decidedAt?: number;
    /** Sent with "Ask for changes" */
    note?: string;
    /** Approved with changes: `args` are as approved, `originalArgs` as asked */
    edited?: boolean;
    originalArgs?: ApprovalArgs;
  };
/** The stack's words – rename any through `stackLabels` */
export type ApprovalStackLabels = Record<"heading" | "waiting" | "decided" | "run" | "allDecided" | "nothingWaits" | "empty" | "blocking" | "holds" | "held" | "released" | "approvedEdited" | "changed" | "asked" | "note" | "diff" | "args" | Exclude<ApprovalStatus, "pending">, string>;

/** Details of the events */
export type ApprovalStatusChange = {
  status: ApprovalStatus;
  /** With `editableArgs`, on approve: the arguments as approved – edited or not */
  args?: ApprovalArgs;
  /** With `editableArgs`, on approve: whether any argument was changed */
  edited?: boolean;
  /** "changes-requested": the note */
  note?: string;
  /** With `scopes`, on approve: how long it holds, and when a timed one ends (epoch ms) */
  scope?: ApprovalScope;
  until?: number;
};
/** What onApprove is called with – `request` is the one approved in the stack */
export type ApprovalDecision = { always: boolean; args?: ApprovalArgs; edited?: boolean; scope?: ApprovalScope; until?: number; request?: ApprovalRequest };
export type ApprovalDeny = { reason: DenyReason };
export type ApprovalDetailsChange = { details: ApprovalDetail[]; index: number; label: string; value: string };
export type ApprovalEvidenceSelect = { evidence: ApprovalEvidence; index: number };
export type ApprovalScopeChange = { scope: ApprovalScope };
export type ApprovalRevoke = { scope: ApprovalScope };
export type ApprovalGrantExpire = { until: number };
export type ApprovalRequestsChange = { requests: ApprovalRequest[]; request: ApprovalRequest; status: ApprovalStatus; note?: string; args?: ApprovalArgs; edited?: boolean };

const RISK_LABEL: Record<ApprovalRisk, string> = { low: "Low", medium: "Medium", high: "High" };
/** The countdown announces itself once, this long before it runs out */
const WARN_AT = 20_000;

/** Escape belongs to the content it was pressed in (a field or menu inside the preview), not to Deny */
const ownsEscape = (el: Element | null) => !!el?.closest?.(".ui-ap__custom, .ui-ap__details, .ui-ap__argform, textarea, select, [contenteditable=''], [contenteditable='true'], input:not([type='checkbox'])");
const timerText = (s: number) => `Expires in ${s} seconds unless approved. The timer pauses while the card is hovered or focused.`;
/** 0:42, 2:05 */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** just now, 4 min ago, 2 h ago */
function ago(t: number, now: number) {
  const s = Math.floor((now - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return `${Math.floor(s / 3600)} h ago`;
}
/** Text as it is, an element cloned */
const content = (v: string | Element | undefined) => (v === undefined ? nothing : typeof v === "string" ? v : v.cloneNode(true));

/** A boolean attribute that defaults to true: "false" turns it off */
const onByDefault = { fromAttribute: (v: string | null) => v !== "false" };

const clockIcon = (hidden: boolean) =>
  html`<svg viewBox="0 0 16 16" aria-hidden=${ifDefined(hidden ? "true" : undefined)}>${svg`<circle cx="8" cy="8" r="6"></circle><path d="M8 5v3.2l2 1.3"></path>`}</svg>`;

let uid = 0;

/**
 * An agent's request for approval, with Approve / Deny, an optional countdown, and a compact row once decided.
 * @tag tc-approval-card
 * @fires tc-status-change - The card was approved, denied, sent back with a note or expired; detail `{ status }`, plus `{ args, edited }` on approve with `editableArgs`, `{ scope, until }` with `scopes` and `{ note }` for "changes-requested". Cancelable: preventDefault() keeps the status (controlled use)
 * @fires tc-deny - Denied by the user or by the countdown; detail `{ reason: "user" | "timeout" }`
 * @fires tc-expire - The countdown ran out (tc-deny fires too); detail: null
 * @fires tc-edit - Edit was pressed (shown with `editable`); detail: null
 * @fires tc-details-change - An argument was edited in "Edit arguments" mode; detail `{ details, index, label, value }`. Cancelable: preventDefault() keeps the rows (controlled use)
 * @fires tc-evidence-select - An evidence chip without `href` was pressed; detail `{ evidence, index }`
 * @fires tc-scope-change - A "How long" choice was picked; detail `{ scope }`. Cancelable: preventDefault() keeps `scope`
 * @fires tc-revoke - Revoke was pressed on a timed or always approval; detail `{ scope }`. Cancelable: prevented, it stays approved; else the status goes back to "pending"
 * @fires tc-grant-expire - A timed approval ran out, once; detail `{ until }`
 * @fires tc-requests-change - With `requests`: the top request was decided; detail `{ requests, request, status, note?, args?, edited? }`. Cancelable: preventDefault() keeps `requests` (controlled use)
 */
export class TcApprovalCard extends TcElement {
  static override ui = "ap";

  /** The action, e.g. "Send campaign email" – the group's name */
  @property() accessor heading = "";
  /** One line of context below the heading: text, or an element (cloned) */
  @property({ attribute: false }) accessor description: string | Element | undefined = undefined;
  /** Tinted badge in the header; leave out to hide it */
  @property() accessor risk: ApprovalRisk | undefined = undefined;
  /** Icon element in the header tile (cloned) – defaults to a small shield */
  @property({ attribute: false }) accessor icon: Element | undefined = undefined;
  /** Who asks: their avatar (or initials) in the header tile, their name and model before the description */
  @property({ attribute: false }) accessor agent: ApprovalAgent | undefined = undefined;
  /** Key-value rows in the preview, e.g. To, Subject, Scheduled */
  @property({ attribute: false }) accessor details: ApprovalDetail[] | undefined = undefined;
  /** Anything to show above the details, e.g. a recipient list: text, or an element (cloned) */
  @property({ attribute: false }) accessor preview: string | Element | undefined = undefined;
  /** The status */
  @property() accessor status: ApprovalStatus = "pending";
  /**
   * Called on Approve with the "Always allow" choice. Return a promise to show a spinner and lock the card until it
   * settles; a rejection keeps it pending and shows `errorLabel`, and Approve can be pressed again to retry
   */
  @property({ attribute: false }) accessor onApprove: ((decision: ApprovalDecision) => void | Promise<unknown>) | undefined = undefined;
  /** Shown under the buttons when an onApprove promise rejects */
  @property({ attribute: "error-label" }) accessor errorLabel = "Couldn't approve. Try again.";
  /** Shows an "Edit" button (it fires tc-edit) */
  @property({ type: Boolean }) accessor editable = false;
  /** Seconds until the request expires and is denied with reason "timeout" */
  @property({ type: Number, attribute: "expires-in" }) accessor expiresIn: number | undefined = undefined;
  /** Show a "Stop" button next to the countdown that turns the time limit off (WCAG 2.2.1). Default true */
  @property({ attribute: "allow-stop-timer", converter: onByDefault }) accessor allowStopTimer = true;
  /** Its label – the countdown ("Expires in 42 seconds…") describes it */
  @property({ attribute: "stop-timer-label" }) accessor stopTimerLabel = "Stop";
  /** Show the "Always allow this action" checkbox. Default true */
  @property({ attribute: "allow-always", converter: onByDefault }) accessor allowAlways = true;
  /** The "Always allow" checkbox's label */
  @property({ attribute: "always-label" }) accessor alwaysLabel = "Always allow this action";
  /** How long an approval may hold – "once", "timed" (`duration` minutes), "always" – offered as "How long" in place of "Always allow"; never "always" with risk="high" */
  @property({ attribute: false }) accessor scopes: ApprovalScope[] | undefined = undefined;
  /** The "How long" choice */
  @property() accessor scope: ApprovalScope = "once";
  /** Minutes a "timed" approval holds */
  @property({ type: Number }) accessor duration = 60;
  /** The "How long" group's name */
  @property({ attribute: "scopes-label" }) accessor scopesLabel = "How long";
  /** The resolved row's button that takes a timed or always approval back */
  @property({ attribute: "revoke-label" }) accessor revokeLabel = "Revoke";
  /** The Approve button's label */
  @property({ attribute: "approve-label" }) accessor approveLabel = "Approve";
  /** The Deny button's label */
  @property({ attribute: "deny-label" }) accessor denyLabel = "Deny";
  /** The Edit button's label (shown with `editable`) */
  @property({ attribute: "edit-label" }) accessor editLabel = "Edit";
  /** Shows "Ask for changes": a note, then the status "changes-requested" with it */
  @property({ type: Boolean, attribute: "allow-changes" }) accessor allowChanges = false;
  /** The "Ask for changes" button's label */
  @property({ attribute: "ask-changes-label" }) accessor askChangesLabel = "Ask for changes";
  /** The note's label */
  @property({ attribute: "note-label" }) accessor noteLabel = "What should change?";
  /** The note's Send button label */
  @property({ attribute: "send-label" }) accessor sendLabel = "Send";
  /** The note's Cancel button label */
  @property({ attribute: "cancel-label" }) accessor cancelLabel = "Cancel";
  /** Show ⌘↵ / Esc hints on the buttons (the shortcuts work either way). Default true */
  @property({ converter: onByDefault }) accessor shortcuts = true;
  /** Small label on the gray tray above the card, e.g. "Step 4 · gmail.send": text, or an element (cloned) */
  @property({ attribute: false }) accessor label: string | Element | undefined = undefined;
  /** Where the buttons sit: on the gray tray below the card or inside the white card. Default: "tray" in the Standard look, "card" in the Clean look */
  @property() accessor actions: "tray" | "card" | undefined = undefined;
  /** "Why you're seeing this": one line on what made the agent ask, e.g. the rule or threshold it met */
  @property() accessor why: string | undefined = undefined;
  /** The heading of the `why` line */
  @property({ attribute: "why-label" }) accessor whyLabel = "Why you're seeing this";
  /** What happens if the person approves, and if they deny – one sentence each */
  @property({ attribute: false }) accessor consequences: ApprovalConsequences | undefined = undefined;
  /** The heading of the approve consequence */
  @property({ attribute: "if-approve-label" }) accessor ifApproveLabel = "If you approve";
  /** The heading of the deny consequence */
  @property({ attribute: "if-deny-label" }) accessor ifDenyLabel = "If you deny";
  /** Shows "Edit arguments", which turns the text details into fields; each change fires tc-details-change */
  @property({ type: Boolean, attribute: "editable-details" }) accessor editableDetails = false;
  /** The "Edit arguments" button's label */
  @property({ attribute: "edit-details-label" }) accessor editDetailsLabel = "Edit arguments";
  /** The button's label while editing */
  @property({ attribute: "done-details-label" }) accessor doneDetailsLabel = "Done";
  /** Sources the request rests on, shown as chips */
  @property({ attribute: false }) accessor evidence: ApprovalEvidence[] | undefined = undefined;
  /** The heading of the evidence chips */
  @property({ attribute: "evidence-label" }) accessor evidenceLabel = "Evidence";
  /** A file change the action would make, shown as a small unified diff: `{ path, lines: [{ kind, text }] }` */
  @property({ attribute: false }) accessor diff: ApprovalDiff | undefined = undefined;
  /** The heading of the diff */
  @property({ attribute: "diff-label" }) accessor diffLabel = "Changes";
  /** The call's arguments, shown as a readable code block */
  @property({ attribute: false }) accessor args: ApprovalArgs | undefined = undefined;
  /** The heading of the arguments */
  @property({ attribute: "args-label" }) accessor argsLabel = "Arguments";
  /** Lets the person change the arguments before approving: Edit beside them turns each one into a field */
  @property({ type: Boolean, attribute: "editable-args" }) accessor editableArgs = false;
  /** The arguments' JSON Schema (its `properties`): types and choices for the fields */
  @property({ attribute: false }) accessor argsSchema: ApprovalArgsSchema | undefined = undefined;
  /** The arguments' Edit button label */
  @property({ attribute: "edit-args-label" }) accessor editArgsLabel = "Edit";
  /** Its label while editing */
  @property({ attribute: "done-args-label" }) accessor doneArgsLabel = "Done";
  /** The Reset button's label – it puts every argument back */
  @property({ attribute: "reset-args-label" }) accessor resetArgsLabel = "Reset";
  /** The Approve button's label once an argument has changed */
  @property({ attribute: "approve-edited-label" }) accessor approveEditedLabel = "Approve with changes";
  /** The heading of the diff of changed arguments */
  @property({ attribute: "changes-label" }) accessor changesLabel = "Your changes";
  /** One agent run's requests: set, the card is their stack – the first pending one on top as a card of its own (`heading` and `description` name the run), the decided ones listed below */
  @property({ attribute: false }) accessor requests: ApprovalRequest[] | undefined = undefined;
  /** The stack's words, merged over defaultApprovalStackLabels */
  @property({ attribute: false }) accessor stackLabels: Partial<ApprovalStackLabels> = {};
  /** The clock, epoch ms, for the requests' "6m ago" and a timed approval's countdown – unset, request times show the time of day and the card keeps its own */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** Locale for the requests' time of day */
  @property() accessor locale: string | undefined = undefined;

  /** @internal */ @state() accessor always = false;
  /** @internal */ @state() accessor busy = false;
  /** @internal */ @state() accessor failed = false;
  /** @internal */ @state() accessor reason: DenyReason = "user";
  /** @internal When the card was decided – read from the clock after an update, never during render */
  @state() accessor decidedAt: number | null = null;
  /** @internal The card's own clock once decided */
  @state() accessor clockAt = 0;
  /** @internal */ @state() accessor announce = "";
  /** @internal */ @state() accessor hover = false;
  /** @internal */ @state() accessor focusIn = false;
  /** @internal */ @state() accessor tabHidden = false;
  /** @internal */ @state() accessor timerOff = false;
  /** @internal */ @state() accessor mod = "⌘";
  /** @internal */ @state() accessor leaving = false;
  /** @internal */ @state() accessor entering = false;
  /** @internal Milliseconds left on the countdown */
  @state() accessor left = 0;
  /** @internal The countdown's one warning */
  @state() accessor warn = "";
  /** @internal "Edit arguments" mode */
  @state() accessor editingDetails = false;
  /** @internal The detail values when editing first opened for this request – edited rows are marked against them */
  @state() accessor detailsBefore: (string | Element)[] | null = null;
  /** @internal Ask for changes: the note open, and its words */
  @state() accessor noteOpen = false;
  /** @internal */ @state() accessor noteText = "";
  /** @internal With `scopes`: what an approval holds for */
  @state() accessor granted: { scope: ApprovalScope; until?: number; minutes: number } | null = null;

  private readonly uid = `tc-ap-${++uid}`;
  private readonly argsEditor = new ApprovalArgsEditor(this, () => ({
    args: this.args,
    schema: this.argsSchema,
    busy: this.busy,
    uid: this.uid,
    argsLabel: this.argsLabel,
    editLabel: this.editArgsLabel,
    doneLabel: this.doneArgsLabel,
    resetLabel: this.resetArgsLabel,
    changesLabel: this.changesLabel,
    say: (text) => (this.announce = text),
  }));
  private readonly stack = new ApprovalStack(this, this.uid);
  private prevStatus: ApprovalStatus | undefined = undefined;
  private alive = false;
  private expired = false;
  private timer = 0;
  private running = "";
  private stampedFor = "";
  private ticker = 0;
  private grantTimer = 0;
  private grantFor: number | undefined = undefined;
  private grantSaid: number | undefined = undefined;
  private rowFocused = false;
  private lastH = 0;
  private animating = false;
  private morphTimer = 0;
  private wasResolved: boolean | undefined = undefined;
  private ro?: ResizeObserver;
  private ownDescribedBy: string | null = null;

  constructor() {
    super();
    // Safety net: focus never drops to <body> when a focused control inside the card goes away
    new FocusRescueController(this, () => (this.requests ? this.querySelector(".ui-ap__top, .ui-ap__row[tabindex='0']") : this.resolved ? this.rowEl : this.approveBtn));
  }

  /** The arguments as they'd be approved now: `args` with the person's changes */
  get editedArgs(): ApprovalArgs | undefined {
    return this.argsEditor.value;
  }
  /** Some argument differs from `args` */
  get argsEdited() {
    return this.argsEditor.edited;
  }
  private get argsEditable() {
    const a = this.args;
    return this.editableArgs && !!a && typeof a === "object" && !Array.isArray(a) && Object.keys(a).length > 0;
  }

  /** @internal */
  get resolved() {
    return this.status !== "pending";
  }
  private get total() {
    return !this.requests && this.expiresIn && this.expiresIn > 0 ? this.expiresIn * 1000 : 0;
  }
  private get paused() {
    return this.hover || this.focusIn || this.busy || this.tabHidden;
  }
  private get approveBtn() {
    return this.querySelector<HTMLElement>(".ui-ap__approve");
  }
  private get rowEl() {
    return this.querySelector<HTMLElement>(".ui-ap__resolved");
  }
  /** The clock read at a decision – the one place the card reads it */
  private wall() {
    return this.now ?? Date.now();
  }
  private get offered() {
    return offeredScopes(this.scopes ?? [], this.risk === "high");
  }
  private get pickedScope(): ApprovalScope {
    const offered = this.offered;
    return offered.includes(this.scope) ? this.scope : (offered[0] ?? "once");
  }
  /** A timed approval that has run out */
  private get grantEnded() {
    const until = this.granted?.until;
    return this.status === "approved" && until !== undefined && (this.now ?? this.clockAt) >= until;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.alive = true;
    if (!this.hasAttribute("role")) this.setAttribute("role", "group");
    if (this.ownDescribedBy === null) this.ownDescribedBy = this.getAttribute("aria-describedby") ?? "";
    // ⌘ on Apple devices, Ctrl elsewhere
    const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform;
    if (!/mac|iphone|ipad|ipod/i.test(p || navigator.userAgent)) this.mod = "Ctrl";
    document.addEventListener("visibilitychange", this.syncHidden);
    this.addEventListener("keydown", this.onKeyDown);
    this.addEventListener("pointerenter", this.onEnter);
    this.addEventListener("pointerleave", this.onLeave);
    this.addEventListener("focusin", this.onFocusIn);
    this.addEventListener("focusout", this.onFocusOut);
    if (typeof ResizeObserver !== "undefined") {
      // Remember the settled height, so a status change knows where to animate from
      this.ro = new ResizeObserver(() => {
        if (!this.animating) this.lastH = this.offsetHeight;
      });
      this.ro.observe(this);
    }
    this.running = "";
    this.stampedFor = "";
    this.grantFor = undefined;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // An onApprove promise that settles after the card is gone sets nothing
    this.alive = false;
    document.removeEventListener("visibilitychange", this.syncHidden);
    this.removeEventListener("keydown", this.onKeyDown);
    this.removeEventListener("pointerenter", this.onEnter);
    this.removeEventListener("pointerleave", this.onLeave);
    this.removeEventListener("focusin", this.onFocusIn);
    this.removeEventListener("focusout", this.onFocusOut);
    this.ro?.disconnect();
    this.ro = undefined;
    clearTimeout(this.timer);
    clearInterval(this.ticker);
    clearTimeout(this.morphTimer);
    clearTimeout(this.grantTimer);
    this.animating = false;
    this.style.height = "";
  }

  // A hidden tab doesn't eat the time
  private syncHidden = () => {
    this.tabHidden = document.visibilityState === "hidden";
  };
  private onEnter = () => (this.hover = true);
  private onLeave = () => (this.hover = false);
  private onFocusIn = () => (this.focusIn = true);
  private onFocusOut = (e: FocusEvent) => {
    if (!this.contains(e.relatedTarget as Node | null)) this.focusIn = false;
  };
  private onKeyDown = (e: KeyboardEvent) => {
    if (this.requests || this.resolved || this.busy || e.defaultPrevented || e.isComposing) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void this.approve();
    } else if (e.key === "Escape" && !ownsEscape(e.target as Element)) {
      e.preventDefault();
      this.deny("user");
    }
  };

  private setStatus(next: ApprovalStatus, extra: Omit<ApprovalStatusChange, "status"> = {}) {
    const args = next === "approved" && this.argsEditable ? { args: this.editedArgs, edited: this.argsEdited } : {};
    if (this.emit<ApprovalStatusChange>("tc-status-change", { status: next, ...args, ...extra }, { cancelable: true })) this.status = next;
  }

  private async approve() {
    if (this.resolved || this.busy) return;
    // A JSON field that doesn't parse can't be approved: the editor says so and goes to it
    if (this.argsEditable && this.argsEditor.holdInvalid()) return;
    this.failed = false;
    const scope = this.scopes ? this.pickedScope : undefined;
    const until = scope === "timed" ? this.wall() + this.duration * MINUTE : undefined;
    const grant = scope ? { scope, ...(until ? { until } : {}) } : {};
    let result: void | Promise<unknown>;
    try {
      result = this.onApprove?.({ always: scope ? scope === "always" : this.always, ...(this.argsEditable ? { args: this.editedArgs, edited: this.argsEdited } : {}), ...grant });
    } catch {
      this.failed = true;
      return;
    }
    if (result && typeof (result as Promise<unknown>).then === "function") {
      this.busy = true;
      try {
        await result;
      } catch {
        // Stays pending and says so; Approve can be pressed again
        if (this.alive) {
          this.busy = false;
          this.failed = true;
        }
        return;
      }
      if (!this.alive) return;
      this.busy = false;
    }
    this.granted = scope ? { scope, until, minutes: this.duration } : null;
    this.setStatus("approved", grant);
  }

  private deny(why: DenyReason = "user") {
    if (this.resolved || (this.busy && why === "user")) return;
    this.reason = why;
    this.failed = false;
    if (why === "timeout") this.emit("tc-expire", null);
    this.emit<ApprovalDeny>("tc-deny", { reason: why });
    this.setStatus("denied");
  }

  private focusOn(selector: string) {
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(selector)?.focus());
  }
  /** Ask for changes: the note opens in the buttons' place; Send needs words */
  private openNote(open: boolean) {
    if (this.busy) return;
    this.noteOpen = open;
    if (!open) this.noteText = "";
    this.focusOn(open ? ".ui-ap__note-field" : ".ui-ap__ask");
  }
  private sendNote() {
    const note = this.noteText.trim();
    if (this.busy) return;
    if (note) this.setStatus("changes-requested", { note });
    else this.focusOn(".ui-ap__note-field");
  }
  private pickScope(scope: ApprovalScope) {
    if (this.busy || scope === this.pickedScope) return;
    if (this.emit<ApprovalScopeChange>("tc-scope-change", { scope }, { cancelable: true })) this.scope = scope;
  }
  private revoke() {
    const scope = this.granted?.scope;
    if (scope && this.emit<ApprovalRevoke>("tc-revoke", { scope }, { cancelable: true })) this.setStatus("pending");
  }

  /** A detail row that "Edit arguments" turns into a field */
  private canEdit(d: ApprovalDetail) {
    return typeof d.value === "string" && d.editable !== false;
  }

  private toggleDetails() {
    if (this.busy) return;
    if (!this.editingDetails && !this.detailsBefore) this.detailsBefore = (this.details ?? []).map((d) => d.value);
    this.editingDetails = !this.editingDetails;
    if (this.editingDetails) this.focusOn(".ui-ap__arg");
  }

  private editDetail(index: number, field: HTMLInputElement) {
    const rows = this.details ?? [];
    const row = rows[index];
    if (!row) return;
    const value = field.value;
    const details = rows.map((d, i) => (i === index ? { ...d, value } : d));
    if (!this.emit<ApprovalDetailsChange>("tc-details-change", { details, index, label: row.label, value }, { cancelable: true })) {
      // Controlled: the field shows the row's value until the app passes the new rows back
      field.value = typeof row.value === "string" ? row.value : "";
      return;
    }
    this.details = details;
  }

  private stopTimer() {
    // The button goes away with the countdown – focus moves on to Approve first
    rescueFocus(this.querySelector(".ui-ap__stop"), [this.approveBtn]);
    this.timerOff = true;
  }

  /** The resolved row's word: Approved (once, for 1 hour, always), Access expired, Changes asked, Expired, Denied */
  private statusWord() {
    const g = this.granted;
    if (this.status === "approved")
      return !g ? "Approved" : this.grantEnded ? "Access expired" : g.scope === "once" ? "Approved once" : g.scope === "timed" ? `Approved for ${span(g.minutes)}` : "Always approved";
    return this.status === "changes-requested" ? "Changes asked" : this.reason === "timeout" ? "Expired" : "Denied";
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    // New arguments are a new request: the person's changes were to the old ones
    if (changed.has("args") && changed.get("args") !== undefined) this.argsEditor.clear(false);
    const status = this.status;
    if (this.prevStatus === undefined) {
      this.left = this.total;
    } else if (this.prevStatus !== status) {
      if (status === "pending") {
        this.editingDetails = false;
        this.detailsBefore = null;
        this.argsEditor.clear();
        this.noteOpen = false;
        this.noteText = "";
        this.granted = null;
        this.leaving = false;
        this.entering = true;
        this.always = false;
        this.busy = false;
        this.failed = false;
        this.reason = "user";
        this.decidedAt = null;
        this.announce = "";
        this.timerOff = false;
      } else {
        this.leaving = this.prevStatus === "pending";
        this.entering = false;
        this.failed = false;
        this.decidedAt = null;
        this.announce = `${this.statusWord()}: ${this.heading}`;
      }
    }
    // A fresh request gets the full time again
    if (status === "pending" && (this.prevStatus !== status || changed.has("expiresIn"))) {
      this.left = this.total;
      this.expired = false;
      this.warn = "";
    }
    this.prevStatus = status;

    const actions = this.actions ?? (this.resolvedLook === "clean" ? "card" : "tray");
    const total = this.total;
    const describedBy = [this.ownDescribedBy, this.description ? `${this.uid}-desc` : null, this.why && !this.resolved && !this.requests ? `${this.uid}-why` : null, total && !this.resolved && !this.timerOff ? `${this.uid}-timer` : null].filter(Boolean).join(" ");
    this.setAttribute("aria-labelledby", this.resolved ? `${this.uid}-row` : `${this.uid}-title`);
    if (describedBy) this.setAttribute("aria-describedby", describedBy);
    else this.removeAttribute("aria-describedby");
    if (this.busy) this.setAttribute("aria-busy", "true");
    else this.removeAttribute("aria-busy");
    this.dataset.status = status;
    this.toggleAttribute("data-busy", this.busy);
    this.toggleAttribute("data-label", !!this.label);
    this.toggleAttribute("data-stack", !!this.requests);
    this.dataset.actions = actions;
  }

  /**
   * The countdown: one timeout per whole second (no animation frames), paused while hovered, focused, busy or the tab
   * is hidden, off for good with Stop. Time runs out once per request: a card whose page leaves it pending doesn't
   * expire again each time hover or focus restarts the countdown
   */
  private syncTimer() {
    const run = !!this.total && !this.resolved && !this.paused && !this.timerOff && !this.expired;
    const key = run ? `run:${this.total}` : "";
    if (key === this.running) return;
    this.running = key;
    clearTimeout(this.timer);
    if (!run) return;
    const next = () => {
      const wait = this.left % 1000 || 1000;
      this.timer = window.setTimeout(() => {
        const before = this.left;
        this.left -= wait;
        if (before > WARN_AT && this.left <= WARN_AT && this.left > 0) this.warn = `20 seconds left to decide: ${this.heading}. Stop the timer to keep it open.`;
        if (this.left <= 0) {
          this.expired = true;
          this.running = "";
          this.deny("timeout");
          return;
        }
        next();
      }, wait);
    };
    next();
  }

  /** A timed approval: on the card's own clock, wakes when it runs out; says so once (tc-grant-expire) */
  private syncGrant() {
    const until = this.status === "approved" ? this.granted?.until : undefined;
    if (until !== this.grantFor) {
      this.grantFor = until;
      clearTimeout(this.grantTimer);
      if (until !== undefined && this.now === undefined) this.grantTimer = window.setTimeout(() => (this.clockAt = until), Math.max(0, until - this.clockAt));
    }
    if (until !== undefined && this.grantEnded && this.grantSaid !== until) {
      this.grantSaid = until;
      this.announce = `Access expired: ${this.heading}`;
      this.emit<ApprovalGrantExpire>("tc-grant-expire", { until });
    }
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.syncTimer();

    // The decision time is stamped after the update; "just now" turns into "2 min ago" over time
    const stamp = this.resolved ? `${this.status}` : "";
    if (stamp !== this.stampedFor) {
      this.stampedFor = stamp;
      clearInterval(this.ticker);
      if (stamp) {
        const at = this.granted?.until ? this.granted.until - this.granted.minutes * MINUTE : this.wall();
        this.decidedAt = at;
        this.clockAt = at;
        this.ticker = window.setInterval(() => (this.clockAt += 30000), 30000);
      }
    }
    this.syncGrant();

    // The card morphs between its pending and resolved heights; the focus stays in the card
    const resolved = this.resolved;
    if (this.wasResolved === undefined) {
      this.wasResolved = resolved;
      this.lastH = this.offsetHeight;
    } else if (this.wasResolved !== resolved) {
      this.wasResolved = resolved;
      // Keep focus in the card: on the resolved row, or back on Approve for a new request
      const active = document.activeElement;
      if (resolved && active && this.contains(active)) this.rowEl?.focus({ preventScroll: true });
      if (!resolved && this.rowFocused) this.approveBtn?.focus({ preventScroll: true });
      this.rowFocused = false;
      clearTimeout(this.morphTimer);
      const from = this.lastH;
      this.style.height = "";
      const to = this.offsetHeight;
      if (from && from !== to) {
        this.animating = true;
        this.style.height = `${from}px`;
        void this.offsetHeight;
        this.style.height = `${to}px`;
        this.morphTimer = window.setTimeout(() => {
          this.style.height = "";
          this.animating = false;
          this.lastH = this.offsetHeight;
        }, 560);
      } else this.animating = false;
    }
  }

  private renderFoot(alwaysBox: unknown) {
    const total = this.total;
    const secondsLeft = Math.max(0, Math.ceil(this.left / 1000));
    const busy = this.busy;
    const timerOff = this.timerOff;
    return html`<div class="ui-ap__foot">
      ${this.failed ? html`<p class="ui-ap__error" role="alert">${this.errorLabel}</p>` : nothing}
      ${alwaysBox}
      ${total > 0
        ? html`<span class="ui-ap__timer">
            ${timerOff
              ? html`<span class="ui-ap__expires" data-off="">${clockIcon(true)}No time limit</span>`
              : html`<span class="ui-ap__expires" data-paused=${ifDefined(this.paused ? "" : undefined)} data-low=${ifDefined(secondsLeft <= 10 ? "" : undefined)} aria-hidden="true">${clockIcon(false)}Expires in ${clock(secondsLeft)}</span>`}
            ${!timerOff && this.allowStopTimer
              ? html`<button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__stop" aria-describedby="${this.uid}-timer" @click=${() => this.stopTimer()}>${this.stopTimerLabel}</button>`
              : nothing}
          </span>`
        : nothing}
      ${this.noteOpen
        ? renderNote({
            id: `${this.uid}-note`,
            label: this.noteLabel,
            text: this.noteText,
            busy,
            cancelLabel: this.cancelLabel,
            sendLabel: this.sendLabel,
            input: (text) => (this.noteText = text),
            cancel: () => this.openNote(false),
            send: () => this.sendNote(),
          })
        : html`<div class="ui-ap__actions">
        ${this.allowChanges
          ? html`<button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__ask" aria-disabled=${ifDefined(busy ? "true" : undefined)} @click=${() => this.openNote(true)}>${pencilIcon}${this.askChangesLabel}</button>`
          : nothing}
        ${this.editable
          ? html`<button
              type="button"
              class="ui-ap__btn ui-ap__btn--ghost"
              aria-disabled=${ifDefined(busy ? "true" : undefined)}
              @click=${() => {
                if (!this.busy) this.emit("tc-edit", null);
              }}
            >${this.editLabel}</button>`
          : nothing}
        <button type="button" class="ui-ap__btn ui-ap__btn--quiet ui-ap__deny" aria-keyshortcuts="Escape" aria-disabled=${ifDefined(busy ? "true" : undefined)} @click=${() => this.deny("user")}>
          ${this.denyLabel}${this.shortcuts ? html`<kbd class="ui-ap__kbd" aria-hidden="true">Esc</kbd>` : nothing}
        </button>
        <button
          type="button"
          class="ui-ap__btn ui-ap__btn--primary ui-ap__approve"
          aria-keyshortcuts="Meta+Enter Control+Enter"
          aria-disabled=${ifDefined(busy ? "true" : undefined)}
          @click=${() => void this.approve()}
        >
          ${this.argsEditable && this.argsEdited ? this.approveEditedLabel : this.approveLabel}${busy
            ? html`<svg class="ui-ap__spinner" viewBox="0 0 16 16" aria-hidden="true">${svg`<circle cx="8" cy="8" r="6"></circle>`}</svg>`
            : this.shortcuts
              ? html`<kbd class="ui-ap__kbd" aria-hidden="true">${this.mod === "⌘" ? "⌘↵" : "Ctrl ↵"}</kbd>`
              : nothing}
        </button>
      </div>`}
    </div>`;
  }

  private renderPending(alwaysBox: unknown, foot: unknown, actions: "tray" | "card") {
    const leaving = this.leaving;
    const id = this.uid;
    const total = this.total;
    const details = this.details;
    const body = this.preview;
    const risk = this.risk;
    const agent = this.agent;
    const clean = this.resolvedLook === "clean";
    const desc = this.description ? html`<span id=${ifDefined(leaving ? undefined : `${id}-desc`)}>${content(this.description)}</span>` : nothing;
    const head = cardHead({
      icon: this.icon ? svg`${this.icon.cloneNode(true)}` : shieldIcon,
      picture: agent && !this.icon ? (agent.avatar ? agent.avatar.cloneNode(true) : html`<span class="ui-ap__avatar">${initials(agent.name)}</span>`) : undefined,
      title: this.heading,
      id: leaving ? undefined : `${id}-title`,
      subtitle: agent ? html`<span class="ui-ap__agent">${[agent.name, agent.model].filter(Boolean).join(" · ")}</span>${desc === nothing ? nothing : " · "}${desc}` : desc,
      aside: risk
        ? html`<span class="ui-ap__risk" data-risk=${risk}><span class="ui-ap__risk-dot" aria-hidden="true"></span>${RISK_LABEL[risk]}<span class="ui-ap__risk-word"> risk</span></span>`
        : nothing,
    });
    const why = this.why
      ? html`<div class="ui-ap__why">
          <span class="ui-ap__why-label">${infoIcon}${this.whyLabel}</span>
          <p class="ui-ap__why-text" id=${ifDefined(leaving ? undefined : `${id}-why`)}>${this.why}</p>
        </div>`
      : nothing;
    const diff = this.diff?.lines.length ? this.diff : undefined;
    const args = this.args;
    const preview =
      body || details?.length || diff || args
        ? html`<div class="ui-ap__preview">
            ${body ? html`<div class="ui-ap__custom">${content(body)}</div>` : nothing}
            ${details?.length ? this.renderDetails(details, leaving) : nothing}
            ${diff ? renderApprovalDiff(diff, this.diffLabel) : nothing}
            ${args ? (this.argsEditable ? this.argsEditor.render(args, leaving) : renderApprovalArgs(args, this.argsLabel)) : nothing}
          </div>`
        : nothing;
    const outcomes = renderConsequences(this.consequences, this.ifApproveLabel, this.ifDenyLabel);
    const evidence = renderEvidence(this.evidence, this.evidenceLabel, `${id}-evidence`, (ev, index) => this.emit<ApprovalEvidenceSelect>("tc-evidence-select", { evidence: ev, index }));
    // The white card holds the request's content; with none (no preview, no checkbox, buttons on the tray) it's left out
    const hasBody = [why, preview, outcomes, evidence, alwaysBox].some((part) => part !== nothing) || actions === "card";
    return html`<div
      class="ui-ap__pending"
      data-leaving=${ifDefined(leaving ? "" : undefined)}
      data-entering=${ifDefined(this.entering ? "" : undefined)}
      .inert=${leaving}
      aria-hidden=${ifDefined(leaving ? "true" : undefined)}
      @animationend=${(e: AnimationEvent) => {
        if (e.target !== e.currentTarget) return;
        if (this.leaving) this.leaving = false;
        if (this.entering) this.entering = false;
      }}
    >
      ${clean ? nothing : head}
      ${clean || hasBody
        ? html`<div class="ui-ap__card">
            ${clean ? head : nothing}
            ${hasBody
              ? html`<div class="ui-ap__body">
                  ${why}
                  ${preview}
                  ${outcomes}
                  ${evidence}
                  ${alwaysBox}
                  ${actions === "card" ? foot : nothing}
                </div>`
              : nothing}
          </div>`
        : nothing}

      ${actions === "tray" ? foot : nothing}

      ${total > 0 && !this.timerOff
        ? html`<span class="ui-ap__sr" id=${ifDefined(leaving ? undefined : `${id}-timer`)}>${timerText(Math.max(0, Math.ceil(this.left / 1000)))}</span>`
        : nothing}
    </div>`;
  }

  private renderDetails(details: ApprovalDetail[], leaving: boolean) {
    const editable = this.editableDetails && details.some((d) => this.canEdit(d));
    const editing = editable && this.editingDetails;
    const before = this.detailsBefore;
    const toggle = editable
      ? html`<button
          type="button"
          class="ui-ap__btn ui-ap__btn--ghost ui-ap__args-toggle"
          aria-disabled=${ifDefined(this.busy ? "true" : undefined)}
          aria-controls=${ifDefined(leaving ? undefined : `${this.uid}-args`)}
          @click=${() => this.toggleDetails()}
        >${editing ? checkIcon : pencilIcon}${editing ? this.doneDetailsLabel : this.editDetailsLabel}</button>`
      : nothing;
    return html`<dl class="ui-ap__details" id=${ifDefined(editable && !leaving ? `${this.uid}-args` : undefined)} ?data-editing=${editing}>
        ${details.map((d, i) => {
          const edited = !!before && i < before.length && before[i] !== d.value;
          return html`<div class="ui-ap__detail" ?data-edited=${edited}><dt>${d.label}</dt><dd>${editing && this.canEdit(d)
              ? html`<input
                  class="ui-ap__arg"
                  type="text"
                  spellcheck="false"
                  autocomplete="off"
                  aria-label=${d.label}
                  .value=${live(d.value as string)}
                  ?disabled=${this.busy}
                  @input=${(e: Event) => this.editDetail(i, e.target as HTMLInputElement)}
                  @keydown=${(e: KeyboardEvent) => {
                    if (e.key !== "Escape" || e.isComposing) return;
                    // Escape leaves the mode, keeping the edits – it never denies from inside a field
                    e.preventDefault();
                    this.editingDetails = false;
                    this.focusOn(".ui-ap__args-toggle");
                  }}
                />`
              : content(d.value)}${edited ? html`<span class="ui-ap__edited">Edited</span>` : nothing}</dd></div>`;
        })}
      </dl>
      ${toggle}`;
  }

  private renderResolved() {
    const status = this.status;
    const g = status === "approved" ? this.granted : null;
    const ended = this.grantEnded;
    const at = this.now ?? this.clockAt;
    const ticking = !!g?.until && !ended;
    return html`<div
      class="ui-ap__card ui-ap__resolved"
      tabindex="-1"
      data-status=${status}
      ?data-expired=${ended}
      @focus=${() => (this.rowFocused = true)}
      @blur=${(e: FocusEvent) => {
        // A blur from being removed (the card resets) keeps the flag, so focus can return to Approve
        if (e.relatedTarget || (e.currentTarget as HTMLElement).isConnected) this.rowFocused = false;
      }}
    >
      <span class="ui-ap__mark" aria-hidden="true">
        <svg viewBox="0 0 16 16">${status === "approved" && !ended
          ? svg`<path d="M4.2 8.4 6.9 11 11.8 5.6" pathLength="1"></path>`
          : status === "changes-requested"
            ? svg`<path d="M4.5 8h7" pathLength="1"></path>`
            : svg`<path d="M5.2 5.2 10.8 10.8M10.8 5.2 5.2 10.8" pathLength="1"></path>`}</svg>
      </span>
      <span class="ui-ap__row-title" id="${this.uid}-row">${this.heading}</span>
      <span class="ui-ap__row-status">${this.statusWord()}${status === "approved" && this.always ? html`<span class="ui-ap__row-extra"> · Always</span>` : nothing}${ticking
        ? html`<span class="ui-ap__row-time"> · ${timeLeft(g!.until! - at)}</span>`
        : this.decidedAt !== null
          ? html`<span class="ui-ap__row-time"> · ${ago(this.decidedAt, this.clockAt)}</span>`
          : nothing}</span>
      ${g && g.scope !== "once" && !ended ? html`<button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__revoke" @click=${() => this.revoke()}>${this.revokeLabel}</button>` : nothing}
      ${ticking ? renderDrain((g!.until! - at) / (g!.minutes * MINUTE)) : nothing}
    </div>`;
  }

  protected override render() {
    const regions = html`<span class="ui-ap__sr" role="status" aria-live="polite">${this.announce}</span>
      <span class="ui-ap__sr" role="status" aria-live="polite">${this.warn}</span>`;
    if (this.requests) return html`${this.stack.render()}${regions}`;
    const actions = this.actions ?? (this.resolvedLook === "clean" ? "card" : "tray");
    // Clean puts the checkbox in the bottom row with the buttons when they sit inside the card
    const alwaysInFoot = this.resolvedLook === "clean" && actions === "card";
    const offered = this.offered;
    const alwaysBox = this.scopes
      ? offered.length > 1
        ? renderScopes({ offered, scope: this.pickedScope, duration: this.duration, label: this.scopesLabel, busy: this.busy, hint: this.risk === "high" && this.scopes.includes("always"), pick: (s) => this.pickScope(s) })
        : nothing
      : this.allowAlways
        ? html`<label class="ui-ap__always">
            <span class="ui-ap__box">
              <input type="checkbox" .checked=${this.always} ?disabled=${this.busy} @change=${(e: Event) => (this.always = (e.target as HTMLInputElement).checked)} />
              <svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M4 8.3 6.8 11 12 5.2"></path>`}</svg>
            </span>
            <span class="ui-ap__always-label">${this.alwaysLabel}</span>
          </label>`
        : nothing;
    const inFoot = alwaysInFoot && !this.scopes;
    const foot = this.renderFoot(inFoot ? alwaysBox : nothing);
    return html`
      ${this.label ? html`<div class="ui-ap__label">${content(this.label)}</div>` : nothing}
      ${!this.resolved || this.leaving ? this.renderPending(inFoot ? nothing : alwaysBox, foot, actions) : nothing}
      ${this.resolved ? this.renderResolved() : nothing}
      ${regions}
    `;
  }

  static override css = /* css */ `
/* Colors and motion as variables – override them on [data-ui="ap"]. The card sits on the gray tray (Standard, and Clean
   with actions="tray"); Clean's default actions="card" drops the tray. */
[data-ui="ap"] {
  /* The shortcut chip's text inside the ink primary button */
  --tc-approval-card-primary-kbd-fg: light-dark(rgba(255, 255, 255, 0.72), rgba(25, 25, 27, 0.72));
  --tc-approval-card-spin: 800ms;
  /* The tallest a diff or the arguments get before they scroll */
  --tc-approval-card-code-max: 220px;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  container-type: inline-size;
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
  color: var(--tc-text-muted);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-snug);
  letter-spacing: var(--tc-tracking-normal);
  text-align: left;
  -webkit-font-smoothing: antialiased;
  transition: height var(--tc-duration-slowest) var(--tc-ease-move);
}
[data-ui="ap"] *,
[data-ui="ap"] *::before,
[data-ui="ap"] *::after {
  box-sizing: border-box;
}
/* The white card – the pending request and the resolved row both live in one */
.ui-ap__card {
  position: relative;
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-on-tray);
  box-shadow: var(--tc-card-shadow);
}
/* ---------- Pending ---------- */
.ui-ap__body {
  padding: var(--tc-space-4);
}
.ui-ap__body > :first-child {
  margin-top: 0;
}
/* Clean: the header is the card's first row, so the content starts right under it */
:where([data-look="clean"], [data-look="clean"] *).ui-ap__card > .ui-ap__body {
  padding-top: 0;
}
.ui-ap__pending[data-leaving] {
  position: absolute;
  top: var(--tc-tray-inset);
  left: var(--tc-tray-inset);
  right: var(--tc-tray-inset);
  pointer-events: none;
  animation: ui-ap-out var(--tc-duration-moderate) var(--tc-ease-move) both;
}
.ui-ap__pending[data-entering] {
  animation: ui-ap-in var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-instant) both;
}
[data-ui="ap"][data-busy] .ui-ap__pending {
  pointer-events: none;
}
/* The risk badge: a status pill with its dot in both looks */
.ui-ap__risk {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  height: var(--tc-pill-h-lg);
  padding: 0 var(--tc-pill-px-lg);
  border-radius: var(--tc-pill-radius);
  background: var(--tc-fill-default);
  color: var(--tc-text-muted);
  font-size: var(--tc-pill-font-size-lg);
  font-weight: var(--tc-pill-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
}
.ui-ap__risk-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.ui-ap__risk-word {
  white-space: pre;
}
.ui-ap__risk[data-risk="medium"] {
  background: var(--tc-status-warning-bg);
  color: var(--tc-status-warning-fg);
}
.ui-ap__risk[data-risk="high"] {
  background: var(--tc-status-danger-bg);
  color: var(--tc-status-danger-fg);
}
/* Preview: custom content and key-value rows in one soft panel */
:where([data-look="standard"], [data-look="standard"] *).ui-ap__preview {
  display: grid;
  gap: var(--tc-space-3);
  margin-top: var(--tc-space-3-5);
  padding: var(--tc-space-3);
  border-radius: var(--tc-radius-lg);
  background: var(--tc-fill-subtle);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
}
/* Preview: custom content and key-value rows, plain on the card under one hairline – no second gray panel */
:where([data-look="clean"], [data-look="clean"] *).ui-ap__preview {
  display: grid;
  gap: var(--tc-space-3);
  margin-top: var(--tc-space-3-5);
  padding-top: var(--tc-space-3-5);
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
.ui-ap__custom {
  min-width: 0;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ap__custom + .ui-ap__details {
  padding-top: var(--tc-space-3);
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__custom + .ui-ap__details {
  padding-top: var(--tc-space-0-5);
}
.ui-ap__details {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--tc-space-1-5) var(--tc-space-4);
  margin: 0;
}
.ui-ap__detail {
  display: contents;
}
.ui-ap__detail dt {
  color: var(--tc-text-muted);
}
.ui-ap__detail dd {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--tc-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* "Always allow" closes the card */
.ui-ap__always {
  display: flex;
  width: fit-content;
  max-width: 100%;
  margin-top: var(--tc-space-3-5);
  align-items: center;
  gap: var(--tc-space-2);
  min-width: 0;
  cursor: pointer;
  user-select: none;
}
.ui-ap__always-label {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__box {
  position: relative;
  display: grid;
  flex: none;
  width: 16px;
  height: 16px;
}
/* The checkbox's edge is its only cue: --tc-border-control (≥ 3:1) */
.ui-ap__box input {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  margin: 0;
  border-radius: var(--tc-radius-xs);
  background: var(--tc-surface-control);
  box-shadow: inset 0 0 0 1px var(--tc-border-control);
  cursor: pointer;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ap__box input:hover {
  box-shadow: inset 0 0 0 1px var(--tc-border-control-hover);
}
.ui-ap__box input:checked {
  background: var(--tc-surface-inverse);
  box-shadow: inset 0 0 0 1px var(--tc-surface-inverse);
}
.ui-ap__box input:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: var(--tc-focus-ring-offset);
}
.ui-ap__box svg {
  position: absolute;
  inset: 0;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--tc-text-on-inverse);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  transform: scale(0.6);
  transition: opacity var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-moderate) var(--tc-ease-move);
  pointer-events: none;
}
.ui-ap__box input:checked + svg {
  opacity: 1;
  transform: none;
}
/* Optional label on the gray tray above the card */
.ui-ap__label {
  overflow: hidden;
  padding: var(--tc-space-1-5) var(--tc-space-2) var(--tc-space-1);
  color: var(--tc-text-muted);
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* The leaving request is laid over the resolved row – below the label when there is one */
[data-ui="ap"][data-label] .ui-ap__pending[data-leaving] { top: 30px; }
/* actions="card": the buttons close the white card instead of sitting on the tray */
:where([data-look="standard"], [data-look="standard"] *).ui-ap__body > .ui-ap__foot { min-height: 0; margin-top: var(--tc-space-3-5); padding: 0; }
/* actions="card" (the default): one clean white card – no gray tray around it, the decision is its last row */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-actions="card"] { padding: 0; border-radius: var(--tc-card-radius); background: transparent; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-actions="card"] .ui-ap__card { background: var(--tc-surface-raised); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-actions="card"] .ui-ap__pending[data-leaving] { top: 0; left: 0; right: 0; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-actions="card"][data-label] .ui-ap__pending[data-leaving] { top: 26px; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-actions="card"] .ui-ap__label { padding-left: var(--tc-space-0-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-ap__body > .ui-ap__foot { min-height: 0; margin-top: var(--tc-space-4); padding: var(--tc-space-3-5) 0 0; border-top: var(--tc-hairline) solid var(--tc-divider); }
:where([data-look="clean"], [data-look="clean"] *).ui-ap__body > .ui-ap__foot .ui-ap__always { margin-top: 0; }
/* The tray below the card: countdown on the left, buttons on the right */
.ui-ap__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tc-space-1-5) var(--tc-space-3);
  min-height: 44px;
  padding: var(--tc-space-1-5) var(--tc-space-0-5) var(--tc-space-0-5) var(--tc-space-2-5);
}
.ui-ap__timer {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1);
  min-width: 0;
}
.ui-ap__expires {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  min-width: 0;
  color: var(--tc-text-muted);
  font-size: var(--tc-font-size-sm);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: color var(--tc-duration-slow) var(--tc-ease-standard);
}
.ui-ap__expires svg {
  width: 14px;
  height: 14px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ui-ap__expires[data-low] {
  color: var(--tc-status-warning-fg);
}
.ui-ap__error {
  flex: 1 1 100%;
  order: 1;
  margin: 0;
  color: var(--tc-status-danger-fg);
  font-size: var(--tc-font-size-sm);
}
.ui-ap__actions {
  display: flex;
  flex: 0 0 auto;
  gap: var(--tc-space-1);
  margin-left: auto;
}
/* Buttons: the control pattern, primary/secondary/ghost exactly like Button */
.ui-ap__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--tc-space-2);
  height: var(--tc-control-h-md);
  padding: 0 var(--tc-control-px-md);
  border: 0;
  border-radius: var(--tc-control-radius-md);
  font: inherit;
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-fast) var(--tc-ease-move), opacity var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ap__btn:active {
  transform: scale(0.97);
}
.ui-ap__btn:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: var(--tc-focus-ring-offset);
}
.ui-ap__btn--primary {
  padding-right: var(--tc-space-2);
  background: var(--tc-action-primary-bg);
  color: var(--tc-action-primary-fg);
  box-shadow: var(--tc-action-primary-shadow);
}
.ui-ap__btn--primary:hover {
  background: var(--tc-action-primary-bg-hover);
}
.ui-ap__btn--primary:active {
  background: var(--tc-action-primary-bg-active);
}
/* Deny – Standard: quiet on the tray, a soft fill on hover; Clean: the secondary button */
.ui-ap__btn--quiet {
  padding-right: var(--tc-space-2);
  background: transparent;
  color: var(--tc-text-primary);
}
.ui-ap__btn--quiet:hover {
  background: var(--tc-action-ghost-bg-hover);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__btn--quiet {
  background: var(--tc-action-secondary-bg);
  color: var(--tc-action-secondary-fg);
  box-shadow: var(--tc-action-secondary-shadow);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__btn--quiet:hover {
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow-hover);
}
.ui-ap__btn--ghost {
  background: transparent;
  color: var(--tc-action-ghost-fg);
}
.ui-ap__btn--ghost:hover {
  background: var(--tc-action-ghost-bg-hover);
  color: var(--tc-text-primary);
}
/* "Stop": a small ghost button next to the countdown */
.ui-ap__stop {
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-space-1-5);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-font-size-sm);
}
[data-ui="ap"][data-busy] .ui-ap__btn:not(.ui-ap__approve),
[data-ui="ap"][data-busy] .ui-ap__always {
  opacity: 0.5;
}
[data-ui="ap"][data-busy] .ui-ap__approve {
  cursor: progress;
}
.ui-ap__kbd {
  display: inline-grid;
  place-items: center;
  min-width: var(--tc-kbd-h);
  height: var(--tc-kbd-h);
  padding: 0 var(--tc-kbd-px);
  border-radius: var(--tc-kbd-radius);
  background: var(--tc-kbd-bg);
  box-shadow: var(--tc-kbd-shadow);
  color: var(--tc-kbd-fg);
  font: inherit;
  font-size: var(--tc-kbd-font-size);
  font-weight: var(--tc-kbd-font-weight);
  line-height: var(--tc-line-height-none);
}
.ui-ap__btn--primary .ui-ap__kbd {
  background: var(--tc-kbd-on-inverse-bg);
  box-shadow: none;
  color: var(--tc-approval-card-primary-kbd-fg);
}
.ui-ap__spinner {
  width: 20px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 26 38;
  transform-origin: 50% 50%;
  animation: ui-ap-spin var(--tc-approval-card-spin) linear infinite;
}
/* ---------- Resolved row ---------- */
.ui-ap__resolved {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2-5);
  min-height: 48px;
  padding: var(--tc-space-3) var(--tc-space-3-5);
  animation: ui-ap-in var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-quick) both;
}
.ui-ap__resolved:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: calc(-1 * var(--tc-focus-ring-width));
}
.ui-ap__mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--tc-status-success-bg);
  color: var(--tc-status-success-fg);
  animation: ui-ap-pop var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-fast) both;
}
.ui-ap__resolved[data-status="denied"] .ui-ap__mark {
  background: var(--tc-fill-default);
  color: var(--tc-text-muted);
}
.ui-ap__mark svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ui-ap__mark path {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: ui-ap-draw var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-slow) forwards;
}
.ui-ap__row-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--tc-text-primary);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-medium);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__row-status {
  flex: none;
  color: var(--tc-text-muted);
  white-space: nowrap;
}
.ui-ap__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
/* Narrow cards: buttons share the full width, the hints go */
@container (max-width: 400px) {
  .ui-ap__actions {
    flex: 1 1 100%;
    margin-left: 0;
  }
  .ui-ap__foot {
    padding-left: var(--tc-space-0-5);
  }
  .ui-ap__timer {
    padding-left: var(--tc-space-2);
  }
  .ui-ap__actions .ui-ap__btn {
    flex: 1 1 0;
    min-width: 0;
    padding: 0 var(--tc-space-2-5);
  }
  .ui-ap__kbd {
    display: none;
  }
}
@container (max-width: 340px) {
  .ui-ap__body { padding: var(--tc-space-3-5); }
  .ui-ap__risk-word { display: none; }
  .ui-ap__row-time { display: none; }
  .ui-ap__details { column-gap: var(--tc-space-3); }
}
/* Touch screens have no shortcuts */
@media (hover: none) {
  .ui-ap__kbd { display: none; }
}
@keyframes ui-ap-out {
  to { opacity: 0; transform: translateY(-6px) scale(0.985); filter: blur(2px); }
}
@keyframes ui-ap-in {
  from { opacity: 0; transform: translateY(4px); filter: blur(2px); }
  to { opacity: 1; transform: none; filter: none; }
}
@keyframes ui-ap-pop {
  from { opacity: 0; transform: scale(0.5); }
  to { opacity: 1; transform: none; }
}
@keyframes ui-ap-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes ui-ap-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="ap"],
  [data-ui="ap"] *,
  [data-ui="ap"] *::before,
  [data-ui="ap"] *::after {
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
    transition-duration: 1ms !important;
  }
  .ui-ap__spinner { animation: ui-ap-spin var(--tc-duration-shimmer) linear infinite !important; }
  .ui-ap__mark path { stroke-dashoffset: 0; }
}
` + approvalPartsCss + approvalStackCss;
}

if (!customElements.get("tc-approval-card")) customElements.define("tc-approval-card", TcApprovalCard);

declare global {
  interface HTMLElementTagNameMap {
    "tc-approval-card": TcApprovalCard;
  }
}
