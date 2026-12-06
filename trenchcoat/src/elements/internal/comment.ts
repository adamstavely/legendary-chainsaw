import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import type { Look } from "./look";
import { safeMediaUrl } from "./safe-media";
import { adoptStyles } from "./styles";

/*
 * How a comment is drawn – one way, shared by <tc-comment-thread> (the comment and each reply) and <tc-comments-panel>
 * (each entry in the feed): the avatar, the author's name and how long ago, then the text, a leading `/edit` shown as a
 * command tag. The element keeps its own row (`<article class="ui-ct__msg">`, `<li class="ui-cp__item">`) and what
 * belongs to it there – the assistant's status line, Resolve, Run edit – and puts these pieces in it:
 *
 *   <article class="ui-ct__msg">${commentMeta(m.author, look, { time: m.createdAt, now })}${commentText(m.text, look)}</article>
 *
 *   · `aside` goes at the end of the name row, after the time (the panel's Resolve)
 *   · a host sets --tc-comment-avatar-ring (the hairline round a picture) and may set --tc-comment-initials-bg
 *   · call adoptCommentStyles(this) from connectedCallback: the CSS is added to the document once
 */

export type CommentPerson = {
  name: string;
  /** An element (cloned) or an image URL; unset shows initials */
  avatar?: Element | string;
};

/** "just now", "12min ago", "3h ago", "2d ago" */
export function ago(time: number, now: number) {
  const s = Math.max(0, Math.round((now - time) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

/** A comment that is an instruction: it starts with /edit */
export const isEditCommand = (text: string) => /^\/edit\b/i.test(text.trim());

let cloneCount = 0;

/** Clones an icon; ids inside it (SVG gradients) get a fresh suffix so copies don't point at each other */
function cloneIcon(el: Element) {
  const copy = el.cloneNode(true) as Element;
  const withId = [copy, ...copy.querySelectorAll("[id]")].filter((n) => n.id);
  if (!withId.length) return copy;
  const suffix = `-c${++cloneCount}`;
  const ids = new Map(withId.map((n) => [n.id, n.id + suffix]));
  for (const n of [copy, ...copy.querySelectorAll("*")]) {
    for (const a of [...n.attributes]) {
      if (a.name === "id" && ids.has(a.value)) n.setAttribute("id", ids.get(a.value)!);
      else if (a.value.includes("url(#")) n.setAttribute(a.name, a.value.replace(/url\(#([^)]+)\)/g, (all, id: string) => (ids.has(id) ? `url(#${ids.get(id)})` : all)));
      else if ((a.name === "href" || a.name === "xlink:href") && a.value.startsWith("#") && ids.has(a.value.slice(1))) n.setAttribute(a.name, `#${ids.get(a.value.slice(1))}`);
    }
  }
  return copy;
}

/** The author's picture: their element, their image, or their initials. Decorative – the name is next to it */
export function commentAvatar(author: CommentPerson, look: Look) {
  const size = look === "clean" ? 20 : 24;
  if (author.avatar && typeof author.avatar !== "string") return html`<span class="tc-comment__avatar">${cloneIcon(author.avatar)}</span>`;
  if (typeof author.avatar === "string") return html`<img class="tc-comment__avatar" src=${ifDefined(safeMediaUrl(author.avatar))} alt="" width=${size} height=${size} loading="lazy" />`;
  const initials = author.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return html`<span class="tc-comment__avatar tc-comment__avatar--initials" aria-hidden="true">${initials}</span>`;
}

/** The name row: avatar, name, and – when `time` is given – how long ago, then `aside` */
export function commentMeta(author: CommentPerson, look: Look, { time, now = 0, aside }: { time?: Date | number; now?: number; aside?: unknown } = {}) {
  return html`<div class="tc-comment__meta">
    ${commentAvatar(author, look)}
    <span class="tc-comment__name">${author.name}</span>
    ${time !== undefined ? html`<time class="tc-comment__time" datetime=${new Date(time).toISOString()}>${ago(+time, now)}</time>` : nothing}
    ${aside ?? nothing}
  </div>`;
}

/** The text; a leading /edit becomes the command tag */
export function commentText(text: string, look: Look) {
  return html`<p class="tc-comment__text">${isEditCommand(text) ? html`<span class="tc-comment__command">${look === "clean" ? "/edit" : "/Edit"}</span> ${text.trim().replace(/^\/edit\s*/i, "")}` : text}</p>`;
}

export const adoptCommentStyles = (host: Element) => adoptStyles("tc-comment", commentCss, host.ownerDocument);

export const commentCss = /* css */ `
.tc-comment__meta { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.tc-comment__avatar { display: grid; place-items: center; flex: none; width: var(--tc-avatar-md); height: var(--tc-avatar-md); border-radius: 50%; object-fit: cover; overflow: hidden; }
:where([data-look="clean"], [data-look="clean"] *).tc-comment__avatar { width: var(--tc-avatar-sm); height: var(--tc-avatar-sm); }
img.tc-comment__avatar { box-shadow: 0 0 0 var(--tc-hairline) var(--tc-comment-avatar-ring, transparent); }
.tc-comment__avatar svg { display: block; width: 100%; height: 100%; }
.tc-comment__avatar--initials { background: var(--tc-comment-initials-bg, var(--tc-accent-subtle)); font-size: var(--tc-avatar-font-size); font-weight: var(--tc-avatar-font-weight); line-height: var(--tc-line-height-none); color: var(--tc-accent-text); }
:where([data-look="clean"], [data-look="clean"] *).tc-comment__avatar--initials { background: var(--tc-comment-initials-bg, var(--tc-fill-default)); color: var(--tc-text-secondary); }
.tc-comment__name { min-width: 0; overflow: hidden; font-size: var(--tc-font-size-lg); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); white-space: nowrap; text-overflow: ellipsis; }
:where([data-look="clean"], [data-look="clean"] *).tc-comment__name { font-size: var(--tc-font-size-md); color: var(--tc-text-strong); }
.tc-comment__time { flex: none; margin-left: auto; font-size: var(--tc-font-size-sm); white-space: nowrap; color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:where([data-look="clean"], [data-look="clean"] *).tc-comment__time { line-height: var(--tc-line-height-tight); }
.tc-comment__text { margin: var(--tc-space-2) 0 0; font-size: var(--tc-font-size-lg); line-height: var(--tc-line-height-normal); overflow-wrap: anywhere; color: var(--tc-text-secondary); }
/* Clean: text lines up with the name, not the avatar */
:where([data-look="clean"], [data-look="clean"] *).tc-comment__text { margin: var(--tc-space-1) 0 0 var(--tc-space-7); font-size: var(--tc-font-size-md); color: var(--tc-text-primary); }
.tc-comment__command { color: var(--tc-text-muted); }
/* Clean "/edit": a small gray tag */
:where([data-look="clean"], [data-look="clean"] *).tc-comment__command {
  display: inline-block;
  margin-right: 1px;
  padding: 0 var(--tc-space-1);
  border-radius: var(--tc-radius-badge);
  background: var(--tc-fill-default);
  font-size: var(--tc-font-size-sm);
  font-weight: var(--tc-font-weight-medium);
  line-height: var(--tc-line-height-snug);
  color: var(--tc-text-secondary);
}
`;
