import { html, nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { firstOfOverlaps, isWordChar, trimTrailing } from "../inline-details";
import { safeMediaUrl } from "../safe-media";
import { safeUrl } from "../safe-url";
import { checkIcon, copyIcon, externalIcon, factList, glyph, head, linkList, pending, type CardCtx, type CardOut } from "./shared";

/*
 * tc-text-details' contact kinds: email addresses, phone numbers, links (http, https and bare www.) and @handles
 * (including @name@server) – finding them, and their card: an address's domain and Write email, a number's country and
 * Call, a link's host and path (and a warning when it isn't encrypted) and Open, a handle's server – with Copy, and
 * whatever the app knows: a name, a picture, a summary, more fields and links. Dates, version numbers, card numbers,
 * long ids and the @ inside an email address stay plain text.
 */

/** What can be found: email addresses, phone numbers, links and @handles */
export type EntityKind = "email" | "phone" | "url" | "handle";
/** Something found in text: where it is (UTF-16 offsets, `end` exclusive), as written, its kind and its value */
export type EntityMatch = {
  start: number;
  end: number;
  text: string;
  kind: EntityKind;
  /** The address (domain in lower case), the number ("+" and digits, or the digits), the full link, or the handle */
  value: string;
};
/** What the app knows about an address, number, link or handle, as it supplies it */
export type EntityInfo = {
  /** Who or what it belongs to – "Priya Natarajan", "Facilities help desk" */
  name?: string;
  /** A sentence about it */
  summary?: string;
  /** A picture or logo (a data: URL works); decorative */
  avatar?: string;
  /** More facts, as label and value */
  fields?: { label: string; value: string }[];
  /** Links to open – the directory entry, a ticket; http(s), mailto: and tel: only */
  links?: { label: string; url: string }[];
};
/** Every kind, in the order overlapping matches are settled: a link beats the address inside it */
export const entityKinds: readonly EntityKind[] = ["url", "email", "handle", "phone"];
/** What each kind is called on its card */
export const defaultEntityKindLabels: Record<EntityKind, string> = { email: "Email address", phone: "Phone number", url: "Link", handle: "Handle" };

/* ---------- Finding them ---------- */

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'`]+/giu;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}/g;
const HANDLE_RE = /@([A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?)(?:@([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+))?/g;
/** A phone candidate: [+cc] [(area)] digit groups split by spaces, dots or hyphens – checked by readPhone() */
const PHONE_RE = /(?:\+[  ]?)?(?:\(\d{1,4}\)[  .-]?)?\d[\d  ().-]{4,24}\d/g;

function findUrls(s: string, out: EntityMatch[]) {
  for (const m of s.matchAll(URL_RE)) {
    const start = m.index;
    const prev = s[start - 1];
    if (isWordChar(prev) || (prev !== undefined && "@./-".includes(prev))) continue;
    const raw = trimTrailing(m[0]);
    if (/^www\./i.test(raw) && !/^www\.[^\s/?#]+\.[a-z]{2,}/i.test(raw)) continue;
    let href: string;
    try {
      const u = new URL(/^www\./i.test(raw) ? `https://${raw}` : raw);
      if (!u.hostname.includes(".") && u.hostname !== "localhost") continue;
      href = u.href;
    } catch {
      continue;
    }
    // Written without a path, the link is shown and copied without the "/" URL adds
    if (!/^[a-z]+:\/\/[^/]+\//i.test(/^www\./i.test(raw) ? `https://${raw}` : raw) && href.endsWith("/")) href = href.slice(0, -1);
    out.push({ start, end: start + raw.length, text: raw, kind: "url", value: href });
  }
}

function findEmails(s: string, out: EntityMatch[]) {
  for (const m of s.matchAll(EMAIL_RE)) {
    const start = m.index;
    const end = start + m[0].length;
    const prev = s[start - 1];
    // "@name@server" is a handle; an address doesn't start inside a word or another address
    if (isWordChar(prev) || (prev !== undefined && "@.+-".includes(prev))) continue;
    if (isWordChar(s[end]) || s[end] === "@" || s[end] === "-") continue;
    const [local, domain] = m[0].split("@");
    if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) continue;
    out.push({ start, end, text: m[0], kind: "email", value: `${local}@${domain.toLowerCase()}` });
  }
}

function findHandles(s: string, out: EntityMatch[]) {
  for (const m of s.matchAll(HANDLE_RE)) {
    const start = m.index;
    const end = start + m[0].length;
    const prev = s[start - 1];
    if (isWordChar(prev) || (prev !== undefined && "@./+-".includes(prev))) continue;
    if (isWordChar(s[end]) || s[end] === "@") continue;
    // A name needs a letter ("@3" isn't anyone) and stays within the length services allow
    if (!/[A-Za-z]/.test(m[1]) || m[1].length > 39) continue;
    out.push({ start, end, text: m[0], kind: "handle", value: m[2] ? `@${m[1]}@${m[2].toLowerCase()}` : `@${m[1]}` });
  }
}

/**
 * Is this a phone number? International numbers ("+" and 8–15 digits, the country code first) and national ones with
 * 10 or 11 digits ("(555) 010-4477", "020 7946 0958", "1-555-010-4477"). Separators are needed unless it starts with
 * "+", so long digit runs (ids, card numbers) stay plain; dates and version numbers have the wrong shape.
 */
function readPhone(raw: string): string | null {
  const plus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  const parens = raw.match(/[()]/g) ?? [];
  if (parens.length && !(parens.length === 2 && /^[^()]*\(\d{1,4}\)[^()]*$/.test(raw))) return null;
  if (/^\d{4}[-./]\d{1,2}[-./]\d{1,2}$/.test(raw) || /^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}$/.test(raw)) return null;
  const groups = raw
    .replace(/[()+]/g, " ")
    .trim()
    .split(/[  .-]+/)
    .filter(Boolean);
  if (plus) {
    if (digits.length < 8 || digits.length > 15) return null;
    if (groups.length === 1) return `+${digits}`;
    if (groups[0].length > 3) return null;
    if (groups.slice(2).some((g) => g.length < 2) || groups.some((g) => g.length > 6)) return null;
    return `+${digits}`;
  }
  if (groups.length < 2 || digits.length < 10 || digits.length > 11) return null;
  if (groups[0].length < 2 && groups[0] !== "1") return null;
  if (groups.slice(1).some((g) => g.length < 2 || g.length > 6)) return null;
  // Dots only and four short groups: an IP address or a version
  if (/^[\d.]+$/.test(raw) && groups.length === 4 && groups.every((g) => g.length <= 3)) return null;
  return digits;
}

function findPhones(s: string, out: EntityMatch[]) {
  for (const m of s.matchAll(PHONE_RE)) {
    const start = m.index;
    const prev = s[start - 1];
    if (isWordChar(prev) || (prev !== undefined && "+./-#$€£,".includes(prev))) continue;
    // Too long a run ("… 4477 12 times") – take groups off the end until it reads as a number
    let raw = m[0];
    while (raw.length >= 7) {
      const end = start + raw.length;
      const next = s[end];
      const after = s[end + 1];
      const clean = !isWordChar(next) && !((next === "." || next === "-" || next === "/" || next === ",") && /\d/.test(after ?? ""));
      const value = clean ? readPhone(raw) : null;
      if (value) {
        out.push({ start, end, text: raw, kind: "phone", value });
        break;
      }
      const cut = raw.search(/[  .-]+\d+\)?$/);
      if (cut <= 0) break;
      raw = raw.slice(0, cut);
    }
  }
}

/**
 * Every email address, phone number, link and @handle in `text`, in order. `kinds` limits which are looked for. Where
 * two overlap the link wins, then the address, then the handle, then the number.
 */
export function findEntities(text: string, kinds: readonly EntityKind[] = entityKinds): EntityMatch[] {
  const s = String(text ?? "");
  const want = new Set(kinds);
  const found: EntityMatch[] = [];
  for (const k of entityKinds) {
    const list: EntityMatch[] = [];
    if (k === "url") findUrls(s, list);
    else if (k === "email") findEmails(s, list);
    else if (k === "handle") findHandles(s, list);
    else findPhones(s, list);
    found.push(...list);
  }
  // Overlaps are settled with every kind in play, so "a@b.org" inside a link isn't marked when links are off
  return firstOfOverlaps(found).filter((m) => want.has(m.kind));
}

/* ---------- Facts ---------- */

/** Country calling codes the card names (longest prefix wins) */
const COUNTRIES: Record<string, string> = {
  "1": "United States or Canada", "7": "Russia or Kazakhstan", "20": "Egypt", "27": "South Africa", "30": "Greece", "31": "Netherlands",
  "32": "Belgium", "33": "France", "34": "Spain", "36": "Hungary", "39": "Italy", "40": "Romania", "41": "Switzerland", "43": "Austria",
  "44": "United Kingdom", "45": "Denmark", "46": "Sweden", "47": "Norway", "48": "Poland", "49": "Germany", "51": "Peru", "52": "Mexico",
  "54": "Argentina", "55": "Brazil", "56": "Chile", "57": "Colombia", "60": "Malaysia", "61": "Australia", "62": "Indonesia",
  "63": "Philippines", "64": "New Zealand", "65": "Singapore", "66": "Thailand", "81": "Japan", "82": "South Korea", "84": "Vietnam",
  "86": "China", "90": "Türkiye", "91": "India", "92": "Pakistan", "234": "Nigeria", "254": "Kenya", "351": "Portugal", "352": "Luxembourg",
  "353": "Ireland", "354": "Iceland", "358": "Finland", "420": "Czechia", "852": "Hong Kong", "886": "Taiwan", "971": "United Arab Emirates",
  "972": "Israel", "966": "Saudi Arabia",
};

/** The country for an international number, from its calling code */
export function phoneCountry(value: string): string | undefined {
  if (!value.startsWith("+")) return undefined;
  const d = value.slice(1);
  for (const n of [3, 2, 1]) {
    const c = COUNTRIES[d.slice(0, n)];
    if (c) return c;
  }
  return undefined;
}

/** What the value itself tells, as label and value; `warn` marks a link that isn't encrypted */
export function entityFacts(m: EntityMatch): { label: string; value: string; warn?: boolean }[] {
  if (m.kind === "email") {
    const [local, domain] = m.value.split("@");
    return [
      { label: "Mailbox", value: local },
      { label: "Domain", value: domain },
    ];
  }
  if (m.kind === "phone") {
    const country = phoneCountry(m.value);
    return [
      { label: "Number", value: m.value.startsWith("+") ? m.value : m.text.replace(/\s+/g, " ") },
      ...(country ? [{ label: "Country", value: country }] : []),
      { label: "Type", value: m.value.startsWith("+") ? "International" : "National – no country code" },
    ];
  }
  if (m.kind === "url") {
    let u: URL | null = null;
    try {
      u = new URL(m.value);
    } catch {
      u = null;
    }
    if (!u) return [];
    const path = `${u.pathname}${u.search}${u.hash}`;
    const secure = u.protocol === "https:";
    return [
      { label: "Site", value: u.hostname.replace(/^www\./, "") },
      ...(path && path !== "/" ? [{ label: "Path", value: path }] : []),
      secure
        ? { label: "Security", value: /^www\./i.test(m.text) ? "Opens with https (no scheme written)" : "Encrypted (https)" }
        : { label: "Security", value: "Not encrypted (http)", warn: true },
    ];
  }
  const at = m.value.indexOf("@", 1);
  return at > 0
    ? [
        { label: "Name", value: m.value.slice(0, at) },
        { label: "Server", value: m.value.slice(at + 1) },
      ]
    : [{ label: "Name", value: m.value }];
}

/** The card's own action: Write email, Call or Open */
function actionFor(m: EntityMatch): { label: string; url: string } | null {
  if (m.kind === "email") return { label: "Write email", url: `mailto:${m.value}` };
  if (m.kind === "phone") return { label: "Call", url: `tel:${m.value}` };
  if (m.kind === "url") return /^https?:\/\//i.test(m.value) ? { label: "Open", url: m.value } : null;
  return null;
}

/** What Copy copies: the address, the number as written, the full link, the handle */
export const entityCopyText = (m: EntityMatch) => (m.kind === "phone" ? m.text.replace(/\s+/g, " ") : m.value);

/** Is this an answer worth showing: a name, a summary, fields or links */
export const isEntityInfo = (d: unknown): d is EntityInfo => {
  if (!d || typeof d !== "object") return false;
  const i = d as EntityInfo;
  return (typeof i.name === "string" && i.name.trim() !== "") || (typeof i.summary === "string" && i.summary.trim() !== "") || (Array.isArray(i.fields) && i.fields.length > 0) || (Array.isArray(i.links) && i.links.length > 0);
};

/* ---------- The card ---------- */

/* Lucide, ISC – lucide.dev */
const ICONS: Record<EntityKind, TemplateResult> = {
  email: svg`<rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>`,
  phone: svg`<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>`,
  url: svg`<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>`,
  handle: svg`<circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"></path>`,
};
const alertIcon = svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>`;

/** What the status line says once the details are in */
export const entitySaid = (info: EntityInfo) => info.name ?? "";

/** The card for an address, number, link or handle: its facts, what the app knows, Copy and its action */
export function entityCard(m: EntityMatch, c: CardCtx): CardOut {
  const { p } = c;
  const info = c.info as EntityInfo | null;
  const img = info?.avatar ? safeMediaUrl(info.avatar) : undefined;
  const badge = img
    ? html`<div class=${`ui-${p}__badge`} data-image><img class=${`ui-${p}__img`} src=${img} alt="" loading="lazy" decoding="async" @error=${(e: Event) => ((e.target as HTMLElement).hidden = true)} />${glyph(p, ICONS[m.kind], "icon")}</div>`
    : html`<div class=${`ui-${p}__badge`}>${glyph(p, ICONS[m.kind], "icon")}</div>`;
  const action = actionFor(m);
  const url = action ? safeUrl(action.url) : undefined;
  const web = m.kind === "url";
  const copied = c.copied === "value";
  const copy = entityCopyText(m);
  const body = html`${head(c, badge, html`<p class=${`ui-${p}__value`} id=${`${c.uid}-value`}>${m.kind === "phone" ? copy : m.kind === "url" ? m.text : m.value}</p>`)}
    ${factList(p, entityFacts(m), "fact", glyph(p, alertIcon, "warn"))}
    <div class=${`ui-${p}__more`}>
      ${pending(c, "Looking up details…", ["title", "text"]) ??
      html`${info?.name ? html`<p class=${`ui-${p}__name`}>${info.name}</p>` : nothing}
      ${info?.summary ? html`<p class=${`ui-${p}__summary`}>${info.summary}</p>` : nothing} ${factList(p, info?.fields ?? [], "field")} ${linkList(c, info?.links ?? [])}`}
    </div>
    <div class=${`ui-${p}__actions`}>
      <button type="button" class=${`tc-btn-sm ui-${p}__copy-text`} ?data-done=${copied} @click=${() => c.copy(copy, "value", copy)}>
        ${glyph(p, copied ? checkIcon : copyIcon)}<span>${copied ? "Copied" : "Copy"}</span>
      </button>
      ${action && url
        ? html`<a class=${`tc-btn-sm ui-${p}__action`} href=${url} target=${ifDefined(web ? "_blank" : undefined)} rel=${ifDefined(web ? "noopener noreferrer" : undefined)} @click=${(e: MouseEvent) => c.open(e, url)}
            >${glyph(p, web ? externalIcon : ICONS[m.kind])}<span>${action.label}</span>${web ? html`<span class="tc-sr-only"> (opens in a new tab)</span>` : nothing}</a
          >`
        : nothing}
    </div>`;
  return { body, labelledby: `${c.uid}-kind ${c.uid}-value` };
}

/** The contact card's own parts */
export const entityCss = (p: string) => /* css */ `
.ui-${p}__pop[data-family="entity"] .ui-${p}__badge[data-image] { border-radius: var(--tc-radius-full); background: var(--tc-fill-subtle); color: var(--tc-icon-muted); }
.ui-${p}__value { color: var(--tc-text-primary); font-size: var(--tc-font-size-lg); font-weight: var(--tc-font-weight-strong); overflow-wrap: anywhere; }
.ui-${p}__pop[data-kind="phone"] .ui-${p}__value { font-variant-numeric: tabular-nums; }
.ui-${p}__fact[data-warn] dd { color: var(--tc-status-warning-fg); }
.ui-${p}__warn { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.8; }
.ui-${p}__more .ui-${p}__links { margin-top: var(--tc-space-1); }
.ui-${p}__actions { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); padding-top: var(--tc-space-2); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${p}__action { text-decoration: none; }
.ui-${p}__copy-text[data-done] { color: var(--tc-status-success-fg); }
`;
