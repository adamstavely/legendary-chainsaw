import { html, nothing, svg, type TemplateResult } from "lit";
import { firstOfOverlaps, isWordChar, trimTrailing } from "../inline-details";
import { copyButton, factList, glyph, head, linkList, pending, type CardCtx, type CardOut } from "./shared";

/*
 * tc-text-details' identifier kinds: DOIs, IPv4 and IPv6 addresses (with an optional /prefix), file hashes (MD5, SHA-1,
 * SHA-256, SHA-512), CVE ids and parcel tracking numbers – finding and checking them, and their card: the normalised
 * value with Copy, the facts that follow from the value itself (a DOI's prefix and its doi.org link, an address's
 * version and range, a hash's likely algorithm, a CVE's year and NVD link, a parcel's carrier) and whatever the app
 * knows: a title, a CVE's severity, an address's owner and network, a parcel's status, more fields and links.
 *
 * What stays plain: version numbers ("v1.2.3.4"), times ("10:30:00"), numbers with octets past 255 or leading zeros,
 * hex runs of other lengths or in mixed case, and tracking numbers with no carrier named before them (only UPS's "1Z…"
 * numbers are recognised on their own) – a run of digits is too often something else.
 */

/** What can be found: DOIs, IP addresses, file hashes, CVE ids and parcel tracking numbers */
export type IdentifierKind = "doi" | "ip" | "hash" | "cve" | "tracking";
/** An identifier found in text: where it is (UTF-16 offsets, `end` exclusive), as written, its kind and normalised value */
export type IdentifierMatch = {
  start: number;
  end: number;
  text: string;
  kind: IdentifierKind;
  /** The DOI as written, the address (IPv6 compressed, lower case; "/prefix" kept), the hash in lower case, the CVE id in upper case, the tracking number */
  value: string;
  /** For a tracking number: the carrier named before it, or UPS for a "1Z…" number */
  carrier?: string;
};
/** How serious a CVE is, as the app reports it */
export type IdentifierSeverity = "critical" | "high" | "medium" | "low" | "none";
/** What the app knows about an identifier, as it supplies it */
export type IdentifierInfo = {
  /** What it is – a paper's title, a CVE's headline, a file's name */
  title?: string;
  /** A sentence about it */
  summary?: string;
  /** For a CVE: its severity, shown as a chip with the word */
  severity?: IdentifierSeverity;
  /** For a CVE: its CVSS base score, 0–10 */
  score?: number;
  /** For a parcel (or anything with a state): where it stands – "Out for delivery" */
  status?: string;
  /** For an address: who it's registered to */
  owner?: string;
  /** For an address: its network – "AS64500" */
  asn?: string;
  /** More facts, as label and value */
  fields?: { label: string; value: string }[];
  /** Links to open – an advisory, a ticket; http(s), mailto: and tel: only */
  links?: { label: string; url: string }[];
};
/** The range an IP address falls in, and the block that defines it */
export type IpRange = { version: 4 | 6; scope: "public" | "private" | "loopback" | "link-local" | "documentation" | "shared" | "multicast" | "reserved" | "unspecified" | "broadcast" | "mapped"; block?: string };

/** Every kind, in the order overlapping matches are settled */
export const identifierKinds: readonly IdentifierKind[] = ["doi", "cve", "tracking", "ip", "hash"];
/** What each kind is called on its card */
export const defaultIdentifierKindLabels: Record<IdentifierKind, string> = { doi: "DOI", ip: "IP address", hash: "File hash", cve: "CVE", tracking: "Tracking number" };

/* ---------- IP addresses ---------- */

/** An IPv4 address's four numbers, or null: each 0–255 with no leading zeros */
function octets(s: string): number[] | null {
  const parts = s.split(".");
  if (parts.length !== 4) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p) || (p.length > 1 && p.startsWith("0"))) return null;
    const n = Number(p);
    if (n > 255) return null;
    out.push(n);
  }
  return out;
}

/** An IPv6 address's eight groups, or null. "::" stands for one run of zero groups */
function groups6(s: string): number[] | null {
  if (!/^[0-9a-f:]+$/i.test(s) || s.includes(":::")) return null;
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const part = (h: string) => (h === "" ? [] : h.split(":"));
  const head = part(halves[0]);
  const tail = halves.length === 2 ? part(halves[1]) : [];
  if ([...head, ...tail].some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  const known = head.length + tail.length;
  if (halves.length === 1 ? known !== 8 : known > 7) return null;
  return [...head, ...Array<string>(8 - known).fill("0"), ...tail].map((g) => parseInt(g, 16));
}

/** The shortest way to write an IPv6 address (RFC 5952): lower case, no leading zeros, the longest zero run as "::" */
function compress6(g: number[]) {
  let best = -1;
  let bestLen = 1;
  for (let i = 0; i < 8; ) {
    if (g[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && g[j] === 0) j++;
    if (j - i > bestLen) [best, bestLen] = [i, j - i];
    i = j;
  }
  const hex = g.map((n) => n.toString(16));
  if (best < 0) return hex.join(":");
  return `${hex.slice(0, best).join(":")}::${hex.slice(best + bestLen).join(":")}`;
}

/** The range an IP address (with or without a /prefix) falls in, or null when it isn't one */
export function ipRange(value: string): IpRange | null {
  const addr = value.split("/")[0];
  const v4 = octets(addr);
  if (v4) {
    const [a, b, c] = v4;
    if (v4.every((n) => n === 255)) return { version: 4, scope: "broadcast", block: "255.255.255.255/32" };
    if (a === 0) return { version: 4, scope: "unspecified", block: "0.0.0.0/8" };
    if (a === 10) return { version: 4, scope: "private", block: "10.0.0.0/8" };
    if (a === 172 && b >= 16 && b <= 31) return { version: 4, scope: "private", block: "172.16.0.0/12" };
    if (a === 192 && b === 168) return { version: 4, scope: "private", block: "192.168.0.0/16" };
    if (a === 127) return { version: 4, scope: "loopback", block: "127.0.0.0/8" };
    if (a === 169 && b === 254) return { version: 4, scope: "link-local", block: "169.254.0.0/16" };
    if (a === 100 && b >= 64 && b <= 127) return { version: 4, scope: "shared", block: "100.64.0.0/10" };
    if (a === 192 && b === 0 && c === 2) return { version: 4, scope: "documentation", block: "192.0.2.0/24" };
    if (a === 198 && b === 51 && c === 100) return { version: 4, scope: "documentation", block: "198.51.100.0/24" };
    if (a === 203 && b === 0 && c === 113) return { version: 4, scope: "documentation", block: "203.0.113.0/24" };
    if (a >= 224 && a <= 239) return { version: 4, scope: "multicast", block: "224.0.0.0/4" };
    if (a >= 240) return { version: 4, scope: "reserved", block: "240.0.0.0/4" };
    return { version: 4, scope: "public" };
  }
  const g = groups6(addr);
  if (!g) return null;
  if (g.every((n) => n === 0)) return { version: 6, scope: "unspecified", block: "::/128" };
  if (g.slice(0, 7).every((n) => n === 0) && g[7] === 1) return { version: 6, scope: "loopback", block: "::1/128" };
  if (g.slice(0, 5).every((n) => n === 0) && g[5] === 0xffff) return { version: 6, scope: "mapped", block: "::ffff:0:0/96" };
  if ((g[0] & 0xffc0) === 0xfe80) return { version: 6, scope: "link-local", block: "fe80::/10" };
  if ((g[0] & 0xfe00) === 0xfc00) return { version: 6, scope: "private", block: "fc00::/7" };
  if (g[0] === 0x2001 && g[1] === 0x0db8) return { version: 6, scope: "documentation", block: "2001:db8::/32" };
  if ((g[0] & 0xff00) === 0xff00) return { version: 6, scope: "multicast", block: "ff00::/8" };
  return { version: 6, scope: "public" };
}

const SCOPE_WORDS: Record<IpRange["scope"], string> = {
  public: "Public",
  private: "Private",
  loopback: "Loopback – this machine",
  "link-local": "Link-local",
  documentation: "Reserved for documentation",
  shared: "Shared (carrier-grade NAT)",
  multicast: "Multicast",
  reserved: "Reserved",
  unspecified: "Unspecified",
  broadcast: "Broadcast",
  mapped: "IPv4-mapped",
};

/* ---------- Finding them ---------- */

const DOI_RE = /10\.\d{4,9}\/[^\s"<>]+/g;
const CVE_RE = /CVE-(\d{4})-(\d{4,7})/gi;
const UPS_RE = /1Z[0-9A-Z]{16}/g;
const CARRIER_RE = /\b(UPS|FedEx|USPS|DHL|Royal Mail|Parcelforce|DPD|PostNL|Canada Post|Australia Post)\b[\s:]*(?:tracking\b)?[\s:]*(?:(?:no\.?|number|#|id)[\s:]*)?#?([A-Za-z0-9]{8,30})/gi;
const V4_RE = /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?:\/\d{1,2})?/g;
const V6_RE = /[0-9A-Fa-f:]*:[0-9A-Fa-f]*:[0-9A-Fa-f:]*(?:\/\d{1,3})?/g;
const HASH_RE = /[0-9A-Fa-f]{32,128}/g;
const CARRIERS: Record<string, string> = { ups: "UPS", fedex: "FedEx", usps: "USPS", dhl: "DHL", "royal mail": "Royal Mail", parcelforce: "Parcelforce", dpd: "DPD", postnl: "PostNL", "canada post": "Canada Post", "australia post": "Australia Post" };
const HASHES: Record<number, string> = { 32: "MD5", 40: "SHA-1", 64: "SHA-256", 128: "SHA-512" };

/** Not inside a word, and (for numbers) not after a "." or a digit */
const clearBefore = (s: string, i: number, also = "") => {
  const p = s[i - 1];
  return !isWordChar(p) && !(p !== undefined && also.includes(p));
};
const clearAfter = (s: string, i: number, also = "") => {
  const n = s[i];
  if (isWordChar(n)) return false;
  if (n !== undefined && also.includes(n) && /[\dA-Za-z]/.test(s[i + 1] ?? "")) return false;
  return true;
};

function findAll(s: string): IdentifierMatch[] {
  const out: IdentifierMatch[] = [];
  for (const m of s.matchAll(DOI_RE)) {
    if (!clearBefore(s, m.index, ".")) continue;
    const raw = trimTrailing(m[0]);
    if (raw.length <= raw.indexOf("/") + 1) continue;
    out.push({ start: m.index, end: m.index + raw.length, text: raw, kind: "doi", value: raw });
  }
  for (const m of s.matchAll(CVE_RE)) {
    const end = m.index + m[0].length;
    if (!clearBefore(s, m.index, "-") || isWordChar(s[end]) || Number(m[1]) < 1999) continue;
    out.push({ start: m.index, end, text: m[0], kind: "cve", value: m[0].toUpperCase() });
  }
  for (const m of s.matchAll(CARRIER_RE)) {
    const num = m[2];
    const end = m.index + m[0].length;
    // Upper case and digits only, eight digits at least – "DHL depot closes" isn't a number
    if (num !== num.toUpperCase() || (num.match(/\d/g) ?? []).length < 8 || isWordChar(s[end])) continue;
    const start = end - num.length;
    out.push({ start, end, text: num, kind: "tracking", value: num, carrier: CARRIERS[m[1].toLowerCase().replace(/\s+/g, " ")] ?? m[1] });
  }
  for (const m of s.matchAll(UPS_RE)) {
    const end = m.index + m[0].length;
    if (!clearBefore(s, m.index) || isWordChar(s[end])) continue;
    out.push({ start: m.index, end, text: m[0], kind: "tracking", value: m[0], carrier: "UPS" });
  }
  for (const m of s.matchAll(V4_RE)) {
    const end = m.index + m[0].length;
    if (!clearBefore(s, m.index, ".") || !clearAfter(s, end, ".")) continue;
    const [addr, prefix] = m[0].split("/");
    if (!octets(addr) || (prefix !== undefined && (Number(prefix) > 32 || (prefix.length > 1 && prefix.startsWith("0"))))) continue;
    out.push({ start: m.index, end, text: m[0], kind: "ip", value: m[0] });
  }
  for (const m of s.matchAll(V6_RE)) {
    let raw = m[0];
    // A sentence's colon after an address ("… 2001:db8::1: blocked") isn't part of it
    while (raw.endsWith(":") && !raw.endsWith("::")) raw = raw.slice(0, -1);
    const end = m.index + raw.length;
    if (!clearBefore(s, m.index, ":") || !clearAfter(s, end, ":")) continue;
    const [addr, prefix] = raw.split("/");
    const g = groups6(addr);
    if (!g || (prefix !== undefined && Number(prefix) > 128)) continue;
    // Real addresses, not "a::b" in code: all eight groups; "::" with three groups or more, or two led by a full
    // one ("fe80::1"); or ::1
    const written = addr.split(":").filter(Boolean);
    const shortened = addr.includes("::") && (written.length >= 3 || (written.length === 2 && written[0].length >= 3));
    if (!(written.length === 8 || shortened || compress6(g) === "::1")) continue;
    out.push({ start: m.index, end, text: raw, kind: "ip", value: compress6(g) + (prefix !== undefined ? `/${prefix}` : "") });
  }
  for (const m of s.matchAll(HASH_RE)) {
    const end = m.index + m[0].length;
    const h = m[0];
    if (!HASHES[h.length] || !clearBefore(s, m.index) || isWordChar(s[end])) continue;
    // A digit and a letter, in one case: an all-digit run is an id, and Mixed-Case hex is prose or a key
    if (!/\d/.test(h) || !/[a-f]/i.test(h) || (h !== h.toLowerCase() && h !== h.toUpperCase())) continue;
    out.push({ start: m.index, end, text: h, kind: "hash", value: h.toLowerCase() });
  }
  return out;
}

/**
 * Every DOI, IP address, file hash, CVE id and tracking number in `text`, in order. `kinds` limits which are looked
 * for. Where two overlap, the earlier kind in `identifierKinds` wins.
 */
export function findIdentifiers(text: string, kinds: readonly IdentifierKind[] = identifierKinds): IdentifierMatch[] {
  const want = new Set(kinds);
  const all = findAll(String(text ?? ""));
  const rank = (k: IdentifierKind) => identifierKinds.indexOf(k);
  return firstOfOverlaps(all.sort((a, b) => rank(a.kind) - rank(b.kind) || a.start - b.start)).filter((m) => want.has(m.kind));
}

/* ---------- Facts ---------- */

/** doi.org's address for a DOI: "#" and "?" escaped, the rest as the DOI is written */
const doiUrl = (doi: string) => `https://doi.org/${encodeURI(doi).replace(/#/g, "%23").replace(/\?/g, "%3F")}`;

/** How many addresses a block of `bits` host bits holds, in words: exact up to 2^52, then as a power of two */
const addresses = (bits: number) => (bits === 0 ? "1 address" : bits <= 52 ? `${(2 ** bits).toLocaleString("en")} addresses` : `2^${bits} addresses`);

/** What the value itself tells, as label and value */
export function identifierFacts(m: IdentifierMatch): { label: string; value: string }[] {
  if (m.kind === "doi") {
    const slash = m.value.indexOf("/");
    return [
      { label: "Prefix", value: m.value.slice(0, slash) },
      { label: "Suffix", value: m.value.slice(slash + 1) },
    ];
  }
  if (m.kind === "ip") {
    const r = ipRange(m.value);
    const prefix = m.value.split("/")[1];
    return [
      { label: "Version", value: r?.version === 6 ? "IPv6" : "IPv4" },
      { label: "Range", value: r ? `${SCOPE_WORDS[r.scope]}${r.block ? ` (${r.block})` : ""}` : "" },
      ...(prefix !== undefined ? [{ label: "Prefix", value: `/${prefix} – ${addresses((r?.version === 6 ? 128 : 32) - Number(prefix))}` }] : []),
    ];
  }
  if (m.kind === "hash")
    return [
      { label: "Algorithm", value: `${HASHES[m.value.length]} (by length)` },
      { label: "Length", value: `${m.value.length} hex characters, ${m.value.length * 4} bits` },
    ];
  if (m.kind === "cve") {
    const [, year, seq] = m.value.split("-");
    return [
      { label: "Year", value: year },
      { label: "Number", value: seq },
    ];
  }
  return [{ label: "Carrier", value: m.carrier ?? "" }];
}

/** The links the value itself gives: doi.org for a DOI; NVD and CVE.org for a CVE */
export function identifierLinks(m: IdentifierMatch): { label: string; url: string }[] {
  if (m.kind === "doi") return [{ label: "Open at doi.org", url: doiUrl(m.value) }];
  if (m.kind === "cve")
    return [
      { label: "NVD", url: `https://nvd.nist.gov/vuln/detail/${m.value}` },
      { label: "CVE.org", url: `https://www.cve.org/CVERecord?id=${m.value}` },
    ];
  return [];
}

const SEVERITY: Record<IdentifierSeverity, { word: string; tone: string }> = {
  critical: { word: "Critical", tone: "danger" },
  high: { word: "High", tone: "danger" },
  medium: { word: "Medium", tone: "warning" },
  low: { word: "Low", tone: "info" },
  none: { word: "None", tone: "neutral" },
};

/** Is this an answer worth showing: a title, summary, status, owner, network, severity, fields or links */
export const isIdentifierInfo = (d: unknown): d is IdentifierInfo => {
  if (!d || typeof d !== "object") return false;
  const i = d as IdentifierInfo;
  const text = (v: unknown) => typeof v === "string" && v.trim() !== "";
  return text(i.title) || text(i.summary) || text(i.status) || text(i.owner) || text(i.asn) || (typeof i.severity === "string" && i.severity in SEVERITY) || (Array.isArray(i.fields) && i.fields.length > 0) || (Array.isArray(i.links) && i.links.length > 0);
};

/* ---------- The card ---------- */

/* Lucide, ISC – lucide.dev */
const ICONS: Record<IdentifierKind, TemplateResult> = {
  doi: svg`<path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path>`,
  ip: svg`<rect x="16" y="16" width="6" height="6" rx="1"></rect><rect x="2" y="16" width="6" height="6" rx="1"></rect><rect x="9" y="2" width="6" height="6" rx="1"></rect><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"></path><path d="M12 12V8"></path>`,
  hash: svg`<line x1="4" x2="20" y1="9" y2="9"></line><line x1="4" x2="20" y1="15" y2="15"></line><line x1="10" x2="8" y1="3" y2="21"></line><line x1="16" x2="14" y1="3" y2="21"></line>`,
  cve: svg`<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="M12 8v4"></path><path d="M12 16h.01"></path>`,
  tracking: svg`<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path><path d="M12 22V12"></path><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path><path d="m7.5 4.27 9 5.15"></path>`,
};

/** What the status line says once the details are in */
export const identifierSaid = (d: IdentifierInfo) => [d.title, d.severity ? `${SEVERITY[d.severity].word} severity` : "", d.status].filter(Boolean).join(", ");

/** The card for an identifier: its value with Copy, its facts, what the app knows and its links */
export function identifierCard(m: IdentifierMatch, c: CardCtx): CardOut {
  const { p } = c;
  const info = c.info as IdentifierInfo | null;
  const badge = html`<div class=${`ui-${p}__badge`}>${glyph(p, ICONS[m.kind], "icon")}</div>`;
  const value = html`<div class=${`ui-${p}__row`}><code class=${`ui-${p}__code`} id=${`${c.uid}-value`}>${m.value}</code>${copyButton(c, m.value, "value", c.label)}</div>`;
  const body = html`${head(c, badge, value)} ${factList(p, identifierFacts(m))}
    <div class=${`ui-${p}__more`}>${pending(c, "Looking up details…", ["title", "text"]) ?? (info ? more(p, info) : nothing)}</div>
    ${linkList(c, [...identifierLinks(m), ...(info?.links ?? [])], { label: "Links", part: "links" })}`;
  return { body, labelledby: `${c.uid}-kind ${c.uid}-value` };
}

function more(p: string, info: IdentifierInfo) {
  const sev = info.severity && SEVERITY[info.severity];
  const score = typeof info.score === "number" && Number.isFinite(info.score) ? info.score.toFixed(1) : "";
  const fields = [...(info.owner ? [{ label: "Owner", value: info.owner }] : []), ...(info.asn ? [{ label: "Network", value: info.asn }] : []), ...(info.fields ?? [])];
  return html`${sev || info.status
      ? html`<p class=${`ui-${p}__chips`}>
          ${sev ? html`<span class=${`ui-${p}__chip`} data-tone=${sev.tone}><span class=${`ui-${p}__dot`} aria-hidden="true"></span>${sev.word}${score ? html` <span class=${`ui-${p}__score`}>${score}</span>` : nothing}<span class="tc-sr-only"> severity</span></span>` : nothing}
          ${info.status ? html`<span class=${`ui-${p}__chip`} data-tone="neutral">${info.status}</span>` : nothing}
        </p>`
      : nothing}
    ${info.title ? html`<p class=${`ui-${p}__title`}>${info.title}</p>` : nothing} ${info.summary ? html`<p class=${`ui-${p}__summary`}>${info.summary}</p>` : nothing} ${factList(p, fields, "field")}`;
}

/** The identifier card's own parts */
export const identifierCss = (p: string) => /* css */ `
.ui-${p}__row { display: flex; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-${p}__code { flex: 1; min-width: 0; color: var(--tc-text-primary); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); overflow-wrap: anywhere; word-break: break-all; user-select: all; -webkit-user-select: all; }
.ui-${p}__pop[data-family="identifier"] > .ui-${p}__links { padding-top: var(--tc-space-2); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${p}__chips { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); }
.ui-${p}__chip { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-height: 22px; padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-full); background: var(--tc-fill-default); color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); }
.ui-${p}__chip[data-tone="danger"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-${p}__chip[data-tone="warning"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-${p}__chip[data-tone="info"] { background: var(--tc-status-info-bg); color: var(--tc-status-info-fg); }
.ui-${p}__dot { width: 6px; height: 6px; border-radius: var(--tc-radius-full); background: currentColor; }
.ui-${p}__score { font-variant-numeric: tabular-nums; }
@media (forced-colors: active) {
  .ui-${p}__chip { border: 1px solid CanvasText; }
}
`;
