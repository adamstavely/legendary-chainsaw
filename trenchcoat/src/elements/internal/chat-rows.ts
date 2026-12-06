import { html, nothing, svg, type TemplateResult } from "lit";
import { AGENT_STATUS_ORDER, agentStatusCss, agentStatusMark, defaultAgentStatusLabels, isAgentStatus, type AgentStatus } from "./agent-status";
import type { Look } from "./look";
import { formatDate } from "./util";

/*
 * Chat History's parts that don't need the element: its icons in both looks, the search-match marks, the grouping
 * (by date with the folders first, or by folder, project or status), and a session's extras on its row – the status
 * mark, the unread dot, and a second line with the branch, what it's doing and how long ago. The element passes its
 * class prefix ("chh"), so the markup and its CSS stay its own.
 */

/* ---------- Icons: Standard 24-unit outlines at 16px, Clean thin 16px glyphs ---------- */

export type ChatIconName = "search" | "close" | "compose" | "pin" | "more" | "chevron" | "folder" | "undo" | "context" | "archive";

/** The icons in both looks, drawn with prefix `p`'s glyph class */
export const chatIcons = (p: string): Record<Look, Record<ChatIconName, TemplateResult>> => {
  const outline = (d: string) => html`<svg viewBox="0 0 24 24" class=${`ui-${p}__glyph`} aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
  const thin = (d: string, solid = false) => html`<svg viewBox="0 0 16 16" class=${`ui-${p}__glyph`} ?data-solid=${solid} aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
  return {
    standard: {
      search: outline("M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM15.8 15.8 20 20"),
      close: outline("m7.5 7.5 9 9m0-9-9 9"),
      compose: outline("M11 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V13M17.6 4.4a1.9 1.9 0 0 1 2.7 2.7L12.5 15l-3.5.8.8-3.5 7.8-7.9Z"),
      pin: outline("M9.5 4.5h5M10.5 4.5v5.2L7.5 13v1.5h9V13l-3-3.3V4.5M12 14.5v5"),
      more: outline("M6 12h.01M12 12h.01M18 12h.01"),
      chevron: outline("M6.5 9.5 12 15l5.5-5.5"),
      folder: outline("M4 7.5A1.5 1.5 0 0 1 5.5 6h3.8l2 2h7.2A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-10Z"),
      undo: outline("M8 6 4.5 9.5 8 13M5 9.5h9a4.5 4.5 0 0 1 0 9h-3"),
      context: outline("M12 4 4 8l8 4 8-4-8-4ZM4 12l8 4 8-4M4 16l8 4 8-4"),
      archive: outline("M4 5h16v3.5H4ZM5.5 8.5V18a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5M10 12h4"),
    },
    clean: {
      search: thin("M7.2 11.9a4.7 4.7 0 1 0 0-9.4 4.7 4.7 0 0 0 0 9.4ZM10.6 10.6l2.9 2.9"),
      close: thin("m4.5 4.5 7 7m0-7-7 7"),
      compose: thin("M7.5 2.5h-4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-4M11.8 2.2a1.3 1.3 0 0 1 1.9 1.9L8.2 9.6l-2.4.6.6-2.4 5.4-5.6Z"),
      pin: thin("M6 2.5h4M6.8 2.5v3.6L4.8 8.5v1h6.4v-1l-2-2.4V2.5M8 9.5v4"),
      more: thin("M3.5 9.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Zm4.5 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Zm4.5 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z", true),
      chevron: thin("M4.5 6.25 8 9.75l3.5-3.5"),
      folder: thin("M2 4.5a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-7.5Z"),
      undo: thin("M5.5 3.5 3 6l2.5 2.5M3.2 6h6.3a3.5 3.5 0 0 1 0 7H7"),
      context: thin("M8 2.5 2.5 5.25 8 8l5.5-2.75L8 2.5ZM2.5 8 8 10.75 13.5 8M2.5 10.75 8 13.5l5.5-2.75"),
      archive: thin("M2.5 3h11v2.5h-11ZM3.5 5.5v6.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.5M6.5 8h3"),
    },
  };
};

/** The title with every match of `query` (lower case) marked */
export const markMatches = (p: string, text: string, query: string) => {
  if (!query) return text;
  const lower = text.toLowerCase();
  const parts: (string | TemplateResult)[] = [];
  let at = 0;
  for (let i = lower.indexOf(query); i >= 0; i = lower.indexOf(query, i + query.length)) {
    if (i > at) parts.push(text.slice(at, i));
    parts.push(html`<mark class=${`ui-${p}__mark`}>${text.slice(i, i + query.length)}</mark>`);
    at = i + query.length;
  }
  parts.push(text.slice(at));
  return parts;
};

/* ---------- Grouping ---------- */

/** How the chats under Pinned are grouped */
export type ChatGroupBy = "date" | "project" | "status" | "folder";
export type ChatGroupKind = "pinned" | "folder" | "date" | "project" | "status" | "other" | "messages";
export type ChatGroup<C> = { key: string; label: string; kind: ChatGroupKind; items: C[]; total: number };

/** What grouping reads from a chat */
type Groupable = { title: string; updatedAt: number | string | Date; pinned?: boolean; folder?: string | null; project?: string; status?: AgentStatus; branch?: string; detail?: string };

export const msOf = (v: number | string | Date) => (typeof v === "number" ? v : v instanceof Date ? v.getTime() : Date.parse(v));

const months = new Map<string, { sameYear: Intl.DateTimeFormat; otherYear: Intl.DateTimeFormat }>();
const monthLabel = (ms: number, now: number, locale: string | undefined) => {
  let f = months.get(locale ?? "");
  if (!f) months.set(locale ?? "", (f = { sameYear: new Intl.DateTimeFormat(locale, { month: "long" }), otherYear: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }) }));
  const d = new Date(ms);
  return (d.getFullYear() === new Date(now).getFullYear() ? f.sameYear : f.otherYear).format(d);
};

/** A search matches the title, and a session's project, branch and detail */
export const chatMatches = (c: Groupable, q: string) => !q || [c.title, c.project, c.branch, c.detail].some((x) => x?.toLowerCase().includes(q));

/**
 * The groups, in order: Pinned, then by `by` – "date": the folders, then Today, Yesterday, Previous 7 days, Previous
 * 30 days and one per month; "folder": the folders, then No folder; "project": one per project A–Z, then Other;
 * "status": needs you, running, failed, idle, done, then Other. Newest first inside each. While searching, a group
 * holds only the matches but keeps its whole count in `total`; a group with no match goes (an empty folder stays
 * while not searching). `keep` hides chats from the matches (a tag filter) without leaving the counts; `narrow`
 * (default: searching) hides empty folders.
 */
export function chatGroups<C extends Groupable>(o: { chats: readonly C[]; folders: readonly { id: string; label: string }[]; query: string; now: number; by: ChatGroupBy; locale?: string; keep?: (c: C) => boolean; narrow?: boolean }): ChatGroup<C>[] {
  const { now, by } = o;
  const n = new Date(now);
  const day = (back: number) => new Date(n.getFullYear(), n.getMonth(), n.getDate() - back).getTime();
  const [today, yesterday, week, month] = [day(0), day(1), day(7), day(30)];
  const q = o.query.trim().toLowerCase();
  const byFolder = by === "date" || by === "folder";
  const folderIds = new Set(o.folders.map((f) => f.id));
  const sorted = o.chats.map((c) => ({ c, t: msOf(c.updatedAt) || 0 })).sort((a, b) => b.t - a.t);
  const all = new Map<string, ChatGroup<C>>();
  const add = (key: string, label: string, kind: ChatGroupKind, c: C, match: boolean) => {
    const g = all.get(key) ?? { key, label, kind, items: [], total: 0 };
    g.total++;
    if (match) g.items.push(c);
    all.set(key, g);
  };
  for (const { c, t } of sorted) {
    // A search matches the title, and a session's project, branch and detail
    const match = (!o.keep || o.keep(c)) && chatMatches(c, q);
    if (c.pinned) add("pinned", "Pinned", "pinned", c, match);
    else if (byFolder && c.folder && folderIds.has(c.folder)) add(`folder:${c.folder}`, "", "folder", c, match);
    else if (by === "folder") add("other", "No folder", "other", c, match);
    else if (by === "project") add(c.project ? `project:${c.project}` : "other", c.project || "Other", c.project ? "project" : "other", c, match);
    else if (by === "status") {
      const s = isAgentStatus(c.status) ? c.status : undefined;
      add(s ? `status:${s}` : "other", s ? defaultAgentStatusLabels[s] : "Other", s ? "status" : "other", c, match);
    } else if (t >= today) add("today", "Today", "date", c, match);
    else if (t >= yesterday) add("yesterday", "Yesterday", "date", c, match);
    else if (t >= week) add("week", "Previous 7 days", "date", c, match);
    else if (t >= month) add("month", "Previous 30 days", "date", c, match);
    else {
      const d = new Date(t);
      // Keys sort newest first: month groups follow the dated ones in the order they're met
      add(`m:${d.getFullYear()}-${d.getMonth()}`, monthLabel(t, now, o.locale), "date", c, match);
    }
  }
  const groups: ChatGroup<C>[] = [];
  const pinned = all.get("pinned");
  if (pinned?.items.length) groups.push(pinned);
  if (byFolder)
    for (const f of o.folders) {
      const key = `folder:${f.id}`;
      const g = all.get(key);
      // Searching hides folders without a match; otherwise an empty folder still shows
      if (!(o.narrow ?? q) || g?.items.length) groups.push({ key, label: f.label, kind: "folder", items: g?.items ?? [], total: g?.total ?? 0 });
    }
  const rank = (g: ChatGroup<C>) => (g.kind === "other" ? 1 : 0);
  const rest = [...all.values()].filter((g) => g.kind !== "pinned" && g.kind !== "folder" && g.items.length);
  if (by === "project") rest.sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
  if (by === "status") rest.sort((a, b) => rank(a) - rank(b) || AGENT_STATUS_ORDER.indexOf(a.key.slice(7) as AgentStatus) - AGENT_STATUS_ORDER.indexOf(b.key.slice(7) as AgentStatus));
  return [...groups, ...rest];
}

/* ---------- A session's extras on its row ---------- */

/** What a row shows besides its title */
type Extras = { status?: AgentStatus; branch?: string; detail?: string; unread?: boolean; updatedAt: number | string | Date };

const MIN = 60_000;
const rtfs = new Map<string, Intl.RelativeTimeFormat>();
/** How long ago, short: "now", "5m ago", "3h ago", "2d ago", then a date (with the year when it isn't this year's) */
export function agoText(ms: number, now: number, locale: string | undefined) {
  if (!Number.isFinite(ms)) return "";
  let rtf = rtfs.get(locale ?? "");
  if (!rtf) rtfs.set(locale ?? "", (rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "narrow" })));
  const diff = Math.max(0, now - ms);
  if (diff < MIN) return rtf.format(0, "second");
  if (diff < 60 * MIN) return rtf.format(-Math.floor(diff / MIN), "minute");
  if (diff < 24 * 60 * MIN) return rtf.format(-Math.floor(diff / (60 * MIN)), "hour");
  if (diff < 7 * 24 * 60 * MIN) return rtf.format(-Math.floor(diff / (24 * 60 * MIN)), "day");
  const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
  return formatDate(ms, locale, sameYear ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" });
}

/** Does the row take a second line */
export const hasMeta = (c: Extras) => !!(c.branch || c.detail);

/** The words the row's accessible name says after the title: the second line as it shows (so the name holds what's
 *  visible, in order – WCAG 2.5.3), then the status in words and unread */
export const extrasWords = (c: Extras, now: number, locale: string | undefined) => {
  const s = isAgentStatus(c.status) ? defaultAgentStatusLabels[c.status] : "";
  return [c.branch, c.detail, hasMeta(c) ? agoText(msOf(c.updatedAt), now, locale) : "", s, c.unread ? "unread" : ""].filter(Boolean) as string[];
};

/** The status mark before the title */
export const extrasLead = (p: string, c: Extras) => (isAgentStatus(c.status) ? agentStatusMark(p, c.status, defaultAgentStatusLabels[c.status]) : nothing);

/** The title, with the branch, detail and time on a second line when it has them */
export const extrasText = (p: string, c: Extras, title: unknown, now: number, locale: string | undefined) => {
  const t = html`<span class=${`ui-${p}__title`}>${title}</span>`;
  if (!hasMeta(c)) return t;
  const rest = [c.detail, agoText(msOf(c.updatedAt), now, locale)].filter(Boolean).join(" · ");
  // The spaces between the parts keep their words apart in the text the name is checked against (WCAG 2.5.3)
  return html`<span class=${`ui-${p}__text`}>${t} <span class=${`ui-${p}__meta`} aria-hidden="true">${c.branch ? html`<span class=${`ui-${p}__branch`}>${c.branch}</span> ` : nothing}${rest ? html`<span class=${`ui-${p}__detail`}>${rest}</span>` : nothing}</span></span>`;
};

/** The unread dot after the title */
export const extrasDot = (p: string, c: Extras) => (c.unread ? html`<span class=${`ui-${p}__unread`} aria-hidden="true"></span>` : nothing);

/** The extras' CSS for prefix `p`; the host has `data-rich` when any row takes a second line, so every row is as tall */
export const extrasCss = (p: string) => /* css */ `
[data-ui="${p}"] { --tc-${p}-dot: 7px; --tc-${p}-row-rich: 46px; }
${agentStatusCss(p)}
.ui-${p}__item .ui-${p}__status svg { width: 14px; height: 14px; }
[data-ui="${p}"][data-rich] .ui-${p}__row { height: var(--tc-${p}-row-rich); }
.ui-${p}__text { flex: 1 1 auto; display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-${p}__meta { display: flex; gap: var(--tc-space-1-5); min-width: 0; font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-regular); line-height: var(--tc-line-height-snug); color: var(--tc-text-muted); white-space: nowrap; }
.ui-${p}__branch { flex: 0 1 auto; min-width: 0; overflow: hidden; font-family: var(--tc-font-mono); text-overflow: ellipsis; }
.ui-${p}__detail { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-${p}__unread { flex: none; width: var(--tc-${p}-dot); height: var(--tc-${p}-dot); margin-right: var(--tc-space-1-5); border-radius: var(--tc-radius-full); background: var(--tc-accent); }
.ui-${p}__item:has(.ui-${p}__unread) .ui-${p}__title { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-${p}__item:is(:hover, [data-menu]) .ui-${p}__unread { display: none; }
@media (forced-colors: active) { .ui-${p}__unread { background: CanvasText; } }
`;
