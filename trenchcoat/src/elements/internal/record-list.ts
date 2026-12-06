import { html, nothing, svg } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { lucideIcon as lucide } from "./masked-rows";
import { safeMediaUrl } from "./safe-media";
import { initials, pick } from "./util";

/*
 * What Record List draws that isn't its logic: the row icons and status marks, how each kind of value is masked and
 * read out while hidden, a row's body (lead, title, value and meta, note, amount, status pill) and the CSS. The
 * element passes its class prefix ("ui-rcl"), so the markup stays exactly its own.
 */

/** The tone a status is drawn in */
export type RecordTone = "success" | "info" | "warning" | "danger" | "neutral";
/** The icons a row can lead with */
export type RecordIcon =
  | "box"
  | "car"
  | "motorcycle"
  | "smartphone"
  | "laptop"
  | "drive"
  | "bank-card"
  | "id-card"
  | "document"
  | "email"
  | "phone"
  | "message"
  | "pin"
  | "home"
  | "work"
  | "star"
  | "history"
  | "user"
  | "building";
/** How a value is masked: its last four ("tail"), IBAN-style, or by what it is (email, phone, address, handle) */
export type RecordMask = "tail" | "iban" | "email" | "phone" | "address" | "handle";

/* Row icons, status marks, copy and check: Lucide (ISC, lucide.dev) */
const ICON: Record<RecordIcon, ReturnType<typeof svg>> = {
  box: svg`<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path>`,
  car: svg`<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"></path><circle cx="7" cy="17" r="2"></circle><path d="M9 17h6"></path><circle cx="17" cy="17" r="2"></circle>`,
  motorcycle: svg`<circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>`,
  smartphone: svg`<rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path>`,
  laptop: svg`<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"></path>`,
  drive: svg`<path d="M22 12H2"></path><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path><path d="M6 16h.01"></path><path d="M10 16h.01"></path>`,
  "bank-card": svg`<rect width="20" height="14" x="2" y="5" rx="2"></rect><path d="M2 10h20"></path>`,
  "id-card": svg`<rect width="18" height="14" x="3" y="5" rx="2"></rect><circle cx="9" cy="11" r="2"></circle><path d="M6 16c.6-1.2 1.7-2 3-2s2.4.8 3 2"></path><path d="M15 10h3"></path><path d="M15 13h3"></path>`,
  document: svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>`,
  email: svg`<rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>`,
  phone: svg`<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>`,
  message: svg`<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>`,
  pin: svg`<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle>`,
  home: svg`<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>`,
  work: svg`<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path><rect width="20" height="14" x="2" y="6" rx="2"></rect>`,
  star: svg`<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"></path>`,
  history: svg`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path>`,
  user: svg`<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>`,
  building: svg`<rect width="16" height="20" x="4" y="2" rx="2" ry="2"></rect><path d="M9 22v-4h6v4"></path><path d="M8 6h.01"></path><path d="M16 6h.01"></path><path d="M12 6h.01"></path><path d="M12 10h.01"></path><path d="M12 14h.01"></path><path d="M16 10h.01"></path><path d="M16 14h.01"></path><path d="M8 10h.01"></path><path d="M8 14h.01"></path>`,
};
const MARK: Record<RecordTone, ReturnType<typeof svg>> = {
  success: svg`<path d="M20 6 9 17l-5-5"></path>`,
  info: svg`<circle cx="12" cy="12" r="4" fill="currentColor"></circle>`,
  warning: svg`<path d="M12 9v4"></path><path d="M12 17h.01"></path><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"></path>`,
  danger: svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`,
  neutral: svg`<path d="M5 12h14"></path>`,
};
/** The header's list icon (Lucide) */
export const listIcon = svg`<path d="M3 12h.01"></path><path d="M3 18h.01"></path><path d="M3 6h.01"></path><path d="M8 12h13"></path><path d="M8 18h13"></path><path d="M8 6h13"></path>`;
export const copyIcon = () => lucide(15, svg`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>`);
export const checkIcon = () => lucide(15, MARK.success);

/* ---------- Masking ---------- */

const bare = (v: string) => v.replace(/\s+/g, "");

/** Whether a value has anything to hide: a "tail" or "iban" value of four characters or fewer doesn't */
export function canMask(kind: RecordMask, v: string) {
  if (kind === "tail") return v.length > 4;
  if (kind === "iban") return bare(v).length > 4;
  return !!v;
}

/**
 * A value masked by kind: the last four ("•••• 1-KX"); IBAN-style keeps the country and check digits ("FR76 •••• 0189");
 * an email keeps its first letter and domain, a phone number its last two digits, an address its last part (the
 * town), a handle its first letter
 */
export function maskValue(kind: RecordMask, v: string) {
  if (kind === "tail") return v.length <= 4 ? "••••" : `•••• ${v.slice(-4)}`;
  if (kind === "iban") {
    const s = bare(v);
    if (s.length <= 4) return "••••";
    return /^[A-Z]{2}\d{2}/.test(s) && s.length > 8 ? `${s.slice(0, 4)} •••• ${s.slice(-4)}` : `•••• ${s.slice(-4)}`;
  }
  if (kind === "email") {
    const at = v.lastIndexOf("@");
    return at > 0 ? `${v[0]}••••${v.slice(at)}` : "••••";
  }
  if (kind === "phone") {
    const digits = v.replace(/\D/g, "");
    return digits.length > 2 ? `•••• •• ${digits.slice(-2)}` : "••••";
  }
  if (kind === "address") {
    const parts = v.split(",").map((p) => p.trim()).filter(Boolean);
    return parts.length > 1 ? `••••, ${parts[parts.length - 1]}` : "••••";
  }
  return v ? `${v[0]}••••` : "••••";
}

/** What a screen reader hears for a masked value */
export function hiddenWords(kind: RecordMask, v: string) {
  if (kind === "tail") return `ending ${v.slice(-4)}, hidden`;
  if (kind === "iban") return `ending ${bare(v).slice(-4)}, hidden`;
  if (kind === "email" && v.includes("@")) return `at ${v.slice(v.lastIndexOf("@") + 1)}, hidden`;
  if (kind === "phone") return `ending ${v.replace(/\D/g, "").slice(-2)}, hidden`;
  if (kind === "address" && v.includes(",")) return `in ${v.split(",").pop()!.trim()}, hidden`;
  return "hidden";
}

/** A shown value as it's printed: an IBAN in groups of four, anything else as given */
export const shownValue = (kind: RecordMask, v: string) => (kind === "iban" ? bare(v).replace(/(.{4})(?=.)/g, "$1 ") : v);

/* ---------- A row's body ---------- */

/** What a row's body needs: it's drawn the same in a list of buttons and in a listbox */
export type RecordBody = {
  title: string;
  subtitle?: string;
  icon?: RecordIcon;
  avatar?: { src?: string; shape?: "round" | "square" };
  value?: string;
  valueLabel?: string;
  mask?: RecordMask;
  meta?: string[];
  note?: string;
};

/** The leading icon or avatar, or nothing */
export function recordLead(p: string, r: RecordBody) {
  if (r.avatar)
    return html`<span class=${`${p}__avatar`} data-shape=${r.avatar.shape ?? "round"} aria-hidden="true"
      >${r.avatar.src ? html`<img class=${`${p}__pic`} src=${ifDefined(safeMediaUrl(r.avatar.src))} alt="" />` : initials(r.title)}</span
    >`;
  if (r.icon) return html`<span class=${`${p}__icon`} aria-hidden="true">${lucide(16, pick(ICON, r.icon, "box"))}</span>`;
  return nothing;
}

/** Title and subtitle, the value (masked or shown) with the meta, and the note */
export function recordMain(p: string, r: RecordBody, shown: boolean) {
  const kind = r.mask ?? "tail";
  const value = r.value
    ? html`<span class=${`${p}__value`} ?data-masked=${!shown}
        >${r.valueLabel ? html`<span class=${`${p}__value-label`}>${r.valueLabel}</span> ` : nothing}${shown
          ? shownValue(kind, r.value)
          : html`<span aria-hidden="true">${maskValue(kind, r.value)}</span><span class=${`${p}__sr`}>${hiddenWords(kind, r.value)}</span>`}</span
      >`
    : nothing;
  const meta = r.meta?.filter(Boolean) ?? [];
  return html`<span class=${`${p}__main`}>
    <span class=${`${p}__title`}><span class=${`${p}__name`}>${r.title}</span>${r.subtitle ? html`<span class=${`${p}__subtitle`}> · ${r.subtitle}</span>` : nothing}</span>
    ${r.value || meta.length ? html`<span class=${`${p}__meta`}>${value}${meta.map((m) => html`<span class=${`${p}__meta-item`}>${m}</span>`)}</span>` : nothing}
    ${r.note ? html`<span class=${`${p}__note`}>${r.note}</span>` : nothing}
  </span>`;
}

/** The status pill: a tint, a mark and a word */
export const recordPill = (p: string, st: { label: string; tone: RecordTone }) =>
  html`<span class=${`${p}__pill`} data-tone=${st.tone}>${lucide(11, pick(MARK, st.tone, "neutral"))}${st.label}</span>`;

/* ---------- CSS ---------- */

/** The element's CSS, scoped by its `ui` prefix */
export const recordListCss = (u: string) => /* css */ `
/* Standard: a gray tray holding a white card */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${u}"] {
  position: relative; box-sizing: border-box; width: 100%;
  padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray);
  container-type: inline-size; font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal);
  color: var(--tc-text-muted); text-align: left; -webkit-font-smoothing: antialiased;
}
/* Clean: one quiet white card */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="${u}"] {
  position: relative; box-sizing: border-box; width: 100%; overflow: hidden;
  border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow);
  container-type: inline-size; font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-regular);
  line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); text-align: left; -webkit-font-smoothing: antialiased;
}
[data-ui="${u}"] *, [data-ui="${u}"] *::before, [data-ui="${u}"] *::after { box-sizing: border-box; }
:where([data-ui="${u}"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="${u}"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="${u}"] ul { margin: 0; padding: 0; list-style: none; }
[data-ui="${u}"] p, [data-ui="${u}"] h4, [data-ui="${u}"] dl, [data-ui="${u}"] dd { margin: 0; }
[data-ui="${u}"] svg { display: block; flex: none; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="${u}"] svg[stroke-width] { stroke-width: 1.6; }
.ui-${u}__sr { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
:where([data-look="standard"], [data-look="standard"] *).ui-${u}__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
/* ----- The header's total, or its counts by status ----- */
.ui-${u}__total { flex: none; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); white-space: nowrap; }
.ui-${u}__total-n { font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-${u}__counts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--tc-space-1); max-width: 60%; }
.ui-${u}__count { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); background: var(--tc-fill-default); color: var(--tc-text-secondary); white-space: nowrap; }
.ui-${u}__count-n { font-variant-numeric: tabular-nums; color: var(--tc-text-primary); }
/* ----- The stats strip ----- */
.ui-${u}__stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--tc-space-3); padding: var(--tc-space-3) var(--tc-space-4); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
.ui-${u}__stat { display: grid; align-content: start; gap: var(--tc-space-0-5); min-width: 0; }
.ui-${u}__stat-label { order: 2; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-${u}__stat-value { order: 1; font-size: var(--tc-font-size-xl); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-tight); letter-spacing: var(--tc-tracking-tight); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-${u}__stat-detail { order: 3; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
/* ----- The filter chips ----- */
.ui-${u}__filters { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-1); }
.ui-${u}__filter { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2-5) !important; border-radius: var(--tc-radius-full); background: var(--tc-fill-subtle) !important; box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${u}__filter:hover { background: var(--tc-fill-default) !important; }
.ui-${u}__filter[aria-pressed="true"] { background: var(--tc-fill-selected) !important; box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-selected); color: var(--tc-text-primary); }
.ui-${u}__filter-count { color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
/* ----- A group: its header with the count, then its rows ----- */
.ui-${u}__group + .ui-${u}__group { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${u}__group-head { display: flex; align-items: center; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-1); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-${u}__group-count { display: inline-grid; place-items: center; min-width: var(--tc-pill-h); height: var(--tc-pill-h); padding: 0 var(--tc-space-1-5); border-radius: var(--tc-pill-radius); background: var(--tc-fill-default); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); letter-spacing: normal; text-transform: none; color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
/* ----- A row: lead, main, amount, status, buttons – empty cells take no room ----- */
.ui-${u}__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto auto; grid-template-areas: "lead main amount pill acts"; align-items: center; min-height: var(--tc-control-h-sm); padding: var(--tc-space-2-5) var(--tc-space-4); }
.ui-${u}__row + .ui-${u}__row { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${u}__icon, .ui-${u}__avatar { grid-area: lead; margin-right: var(--tc-space-3); }
.ui-${u}__main { grid-area: main; }
.ui-${u}__amount { grid-area: amount; margin-left: var(--tc-space-3); }
.ui-${u}__pill { grid-area: pill; margin-left: var(--tc-space-3); }
.ui-${u}__actions { grid-area: acts; margin-left: var(--tc-space-3); }
.ui-${u}__row[role="option"] { cursor: pointer; outline: none; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${u}__row[role="option"]:hover { background: var(--tc-fill-subtle); }
.ui-${u}__row[aria-selected="true"] { background: var(--tc-fill-selected); box-shadow: inset 2px 0 0 var(--tc-border-selected); }
.ui-${u}__row[aria-selected="true"] :is(.ui-${u}__meta, .ui-${u}__value-label, .ui-${u}__amount-label) { color: var(--tc-text-secondary); }
.ui-${u}__row[role="option"]:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-${u}__icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: var(--tc-radius-md); background: var(--tc-fill-subtle); color: var(--tc-icon-muted); }
.ui-${u}__avatar { display: grid; flex: none; place-items: center; width: var(--tc-avatar-md); height: var(--tc-avatar-md); overflow: hidden; border-radius: 50%; background: var(--tc-fill-default); font-size: var(--tc-avatar-font-size); font-weight: var(--tc-avatar-font-weight); color: var(--tc-text-secondary); }
.ui-${u}__avatar[data-shape="square"] { border-radius: var(--tc-avatar-radius-agent); }
.ui-${u}__pic { width: 100%; height: 100%; object-fit: cover; }
.ui-${u}__main { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-${u}__title { overflow: hidden; line-height: var(--tc-line-height-snug); text-overflow: ellipsis; white-space: nowrap; }
.ui-${u}__name { color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-${u}__name { font-weight: var(--tc-font-weight-medium); }
.ui-${u}__subtitle { color: var(--tc-text-secondary); }
.ui-${u}__meta { display: flex; flex-wrap: wrap; gap: var(--tc-space-0-5) var(--tc-space-3); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-muted); }
.ui-${u}__value { font-family: var(--tc-font-mono); font-size: var(--tc-font-size-xs); color: var(--tc-text-secondary); overflow-wrap: anywhere; }
.ui-${u}__value-label { font-family: var(--tc-font-sans); color: var(--tc-text-muted); }
.ui-${u}__value[data-masked] { letter-spacing: var(--tc-tracking-caps); }
.ui-${u}__value[data-masked] .ui-${u}__value-label { letter-spacing: normal; }
.ui-${u}__note { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); }
.ui-${u}__row[data-tone="danger"] .ui-${u}__note { color: var(--tc-status-danger-fg); }
.ui-${u}__row[data-tone="warning"] .ui-${u}__note { color: var(--tc-status-warning-fg); }
.ui-${u}__amount { display: grid; justify-items: end; min-width: 0; }
.ui-${u}__amount-value { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-${u}__amount-label { font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; }
.ui-${u}__pill { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); white-space: nowrap; }
.ui-${u}__pill[data-tone="success"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-${u}__pill[data-tone="info"] { background: var(--tc-status-info-bg); color: var(--tc-status-info-fg); }
.ui-${u}__pill[data-tone="warning"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-${u}__pill[data-tone="danger"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-${u}__pill[data-tone="neutral"] { background: var(--tc-fill-default); color: var(--tc-text-muted); }
/* On a selected row a status's tinted background goes over a solid one, so its text keeps its contrast */
.ui-${u}__row[aria-selected="true"] .ui-${u}__pill[data-tone="success"] { background: linear-gradient(var(--tc-status-success-bg), var(--tc-status-success-bg)), var(--tc-surface-raised); }
.ui-${u}__row[aria-selected="true"] .ui-${u}__pill[data-tone="info"] { background: linear-gradient(var(--tc-status-info-bg), var(--tc-status-info-bg)), var(--tc-surface-raised); }
.ui-${u}__row[aria-selected="true"] .ui-${u}__pill[data-tone="warning"] { background: linear-gradient(var(--tc-status-warning-bg), var(--tc-status-warning-bg)), var(--tc-surface-raised); }
.ui-${u}__row[aria-selected="true"] .ui-${u}__pill[data-tone="danger"] { background: linear-gradient(var(--tc-status-danger-bg), var(--tc-status-danger-bg)), var(--tc-surface-raised); }
.ui-${u}__row[aria-selected="true"] .ui-${u}__pill[data-tone="neutral"] { background: linear-gradient(var(--tc-fill-default), var(--tc-fill-default)), var(--tc-surface-raised); }
/* ----- The row's buttons ----- */
.ui-${u}__actions { display: inline-flex; align-items: center; gap: var(--tc-space-1); }
.ui-${u}__icon-btn { display: grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${u}__icon-btn:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${u}__icon-btn[aria-pressed="true"] { color: var(--tc-text-primary); }
.ui-${u}__action, .ui-${u}__open { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm) !important; border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-font-size-sm); font-weight: var(--tc-control-font-weight); color: var(--tc-action-secondary-fg); transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${u}__action:hover, .ui-${u}__open:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
/* ----- View all, and an empty list ----- */
.ui-${u}__foot { display: flex; justify-content: center; padding: var(--tc-space-2) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${u}__all { height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2) !important; border-radius: var(--tc-control-radius-sm); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-accent-text); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${u}__all:hover { background: var(--tc-action-ghost-bg-hover); }
.ui-${u}__empty { padding: var(--tc-space-6) var(--tc-space-4) !important; color: var(--tc-text-muted); text-align: center; }
@container (max-width: 520px) {
  .ui-${u}__row { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "lead main acts" "lead amount acts" "lead pill acts"; }
  .ui-${u}__amount, .ui-${u}__pill { justify-self: start; justify-items: start; margin: var(--tc-space-1) 0 0; }
  .ui-${u}__counts { max-width: none; justify-content: flex-start; }
}
@media (forced-colors: active) { .ui-${u}__pill, .ui-${u}__count { border: 1px solid CanvasText; } .ui-${u}__row[aria-selected="true"] { outline: 2px solid Highlight; } }
@media (prefers-reduced-motion: reduce) {
  [data-ui="${u}"] *, [data-ui="${u}"] *::before, [data-ui="${u}"] *::after { animation: none !important; transition: none !important; }
}
`;
