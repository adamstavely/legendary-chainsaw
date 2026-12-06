import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { marked, pdfViewerCss } from "./internal/pdf-viewer-parts";
import { safeMediaUrl } from "./internal/safe-media";
import { clamp, prefersReducedMotion as reducedMotion } from "./internal/util";

/*
 * <tc-pdf-viewer> – a document with the passages an answer cites, highlighted where they are. The pages come from
 * the page – an image per page (rendered on the app's side; no PDF parsing here) or its text – with a box over every
 * cited passage on an image page, or the quoted words marked on a text page. The cited passages are listed beside the
 * page ("3 cited passages"); picking one goes to its page and scrolls it into view. One page at a time, or every page
 * in one scroll (`mode="scroll"`). Page through with Previous / Next or the page field, zoom to the width or in steps,
 * and jump from the thumbnails (hidden at narrow widths, where the list moves under the page).
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-pdf-viewer heading="Annual report 2025" .pages=${pages} .highlights=${cited}></tc-pdf-viewer>
 *
 * Rects are in page units – the space of the page's `width` and `height`. `page` (from 1) and `activeHighlight` can
 * be owned by the page: tc-page-change and tc-active-highlight-change are cancelable.
 *
 * Keyboard: Page Up / Page Down turn pages and + / − zoom (anywhere in the viewer but the page field); in the
 * passages and the thumbnails ↑ ↓ move, Home / End go to the ends and Enter or Space picks.
 */

/** One page: an image URL, or its text, and its size in page units (the space the rects are in) */
export type PdfPage = {
  /** The page image's URL – a data: URL works too */
  src?: string;
  /** The page's text, for a page without an image; paragraphs split on blank lines */
  text?: string;
  width: number;
  height: number;
  /** What the page shows, for people who can't see it – "Page 2 of the document" by default */
  alt?: string;
};
/** A box on an image page, in page units */
export type PdfRect = { x: number; y: number; w: number; h: number };
export type PdfHighlightTone = "accent" | "info" | "success" | "warning" | "danger";
/** A cited passage: where it is, and what to call it */
export type PdfHighlight = {
  id: string;
  /** Its page, from 1 */
  page: number;
  /** Boxes on an image page */
  rects?: PdfRect[];
  /** The words cited – marked on a text page, and shown in the list */
  quote?: string;
  /** A short name, e.g. "Revenue by region" */
  label?: string;
  tone?: PdfHighlightTone;
};
/** tc-page-change: the page now, from 1 */
export type PdfPageChange = { page: number };
/** tc-active-highlight-change: the passage picked (null: none) */
export type PdfActiveHighlightChange = { activeHighlight: string | null; highlight: PdfHighlight | null };

// Lucide icons (ISC): file-text, chevron-left, chevron-right, minus, plus, scan (fit)
const docIcon = svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>`;
const ICONS = {
  prev: "m15 18-6-6 6-6",
  next: "m9 18 6-6-6-6",
  out: "M5 12h14",
  in: "M5 12h14M12 5v14",
  fit: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2",
};
const glyph = (d: string) => html`<svg class="ui-pdfv__glyph" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

let instances = 0;

/**
 * A document with the passages an answer cites highlighted on its pages: page through, zoom, and jump to each passage.
 * @tag tc-pdf-viewer
 * @fires tc-page-change - The page changed (`PdfPageChange`: `{ page }`); cancelable – prevented, `page` stays as it was
 * @fires tc-active-highlight-change - A passage was picked (`PdfActiveHighlightChange`: `{ activeHighlight, highlight }`); cancelable – prevented, `activeHighlight` stays as it was
 */
export class TcPdfViewer extends TcElement {
  static override ui = "pdfv";

  /** Names the document */
  @property() accessor heading = "Document";
  /** The file it came from, e.g. "annual-report-2025.pdf" – the quiet line under the heading */
  @property() accessor source: string | undefined = undefined;
  /** The pages, in order */
  @property({ attribute: false }) accessor pages: PdfPage[] = [];
  /** The cited passages */
  @property({ attribute: false }) accessor highlights: PdfHighlight[] = [];
  /** The page shown, from 1 (tc-page-change) */
  @property({ type: Number }) accessor page = 1;
  /** The passage picked, by id (tc-active-highlight-change) */
  @property({ attribute: "active-highlight" }) accessor activeHighlight: string | null = null;
  /** "page": one page at a time; "scroll": every page in one scroll */
  @property() accessor mode: "page" | "scroll" = "page";
  /** "fit": the page fills the width; a number: its scale, 1 being 100 % */
  @property({ converter: { fromAttribute: (v) => (v === "fit" || v === null ? "fit" : Number(v) || "fit") } }) accessor zoom: "fit" | number = "fit";
  /** Leaves out the thumbnails rail */
  @property({ type: Boolean, attribute: "hide-thumbnails" }) accessor hideThumbnails = false;
  /** The passages list's heading; {n} is the count */
  @property({ attribute: "passages-label" }) accessor passagesLabel = "{n} cited passages";

  /** @internal What the status region says */
  @state() accessor said = "";
  /** @internal Roving focus in the passages and the thumbnails */
  @state() accessor focusAt = { list: 0, thumbs: 0 };

  private readonly uid = `tc-pdfv${++instances}`;
  /** Scroll the page view to this passage (or page) after the next update */
  private follow: { id?: string; page?: number } | null = null;
  private tracking = 0;

  private get count() {
    return this.pages.length;
  }
  private get current() {
    return clamp(Math.round(this.page) || 1, 1, Math.max(1, this.count));
  }
  private get sorted() {
    return [...this.highlights].sort((a, b) => a.page - b.page);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("activeHighlight") && this.activeHighlight && !this.highlights.some((h) => h.id === this.activeHighlight) && this.highlights.length) this.activeHighlight = null;
    if (changed.has("page") && this.hasUpdated && this.mode === "scroll" && !this.tracking) this.follow ??= { page: this.current };
    if (changed.has("activeHighlight") && this.activeHighlight) {
      if (this.hasUpdated) this.reveal();
      else this.follow = { id: this.activeHighlight };
    }
  }

  protected override updated() {
    const f = this.follow;
    if (!f) return;
    this.follow = null;
    const view = this.querySelector<HTMLElement>(".ui-pdfv__view");
    const target = f.id ? this.querySelector<HTMLElement>(`[data-hl="${f.id}"]`) : this.querySelector<HTMLElement>(`.ui-pdfv__sheet[data-page="${f.page}"]`);
    if (!view || !target) return;
    const v = view.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const top = view.scrollTop + t.top - v.top - (f.id ? (v.height - t.height) / 2 : 12);
    const left = view.scrollLeft + t.left - v.left - (f.id ? (v.width - t.width) / 2 : 0);
    const behavior = reducedMotion() ? "auto" : "smooth";
    this.tracking++;
    if (typeof view.scrollTo === "function") view.scrollTo({ top: Math.max(0, top), left: Math.max(0, left), behavior });
    else view.scrollTop = Math.max(0, top);
    setTimeout(() => this.tracking--, 400);
  }

  /* ---------- Pages and passages ---------- */

  /** Goes to page p (from 1); true when it changed */
  go(p: number) {
    const page = clamp(Math.round(p), 1, Math.max(1, this.count));
    if (page === this.current) return false;
    if (!this.emit<PdfPageChange>("tc-page-change", { page }, { cancelable: true })) return false;
    this.page = page;
    this.said = `Page ${page} of ${this.count}`;
    if (this.mode === "scroll") this.follow = { page };
    return true;
  }

  /** Picks a passage (tc-active-highlight-change); it's then shown: its page, the passage scrolled into view */
  pick(id: string | null) {
    const highlight = this.highlights.find((h) => h.id === id) ?? null;
    if (id === this.activeHighlight) return this.reveal();
    if (this.emit<PdfActiveHighlightChange>("tc-active-highlight-change", { activeHighlight: highlight?.id ?? null, highlight }, { cancelable: true })) this.activeHighlight = highlight?.id ?? null;
  }

  /** Shows the picked passage – whoever picked it, the list or the page through `activeHighlight` */
  private reveal() {
    const highlight = this.highlights.find((h) => h.id === this.activeHighlight);
    if (!highlight) return;
    const n = this.sorted.indexOf(highlight) + 1;
    if (this.mode === "page" && highlight.page !== this.current) {
      if (!this.emit<PdfPageChange>("tc-page-change", { page: highlight.page }, { cancelable: true })) return;
      this.page = clamp(highlight.page, 1, Math.max(1, this.count));
    }
    this.said = `Passage ${n} of ${this.highlights.length}${highlight.label ? `: ${highlight.label}` : ""}, page ${highlight.page}`;
    this.follow = { id: highlight.id };
  }

  private setZoom(z: "fit" | number) {
    this.zoom = z;
    this.said = z === "fit" ? "Fit to width" : `Zoom ${Math.round(z * 100)}%`;
  }

  /** One step in or out, from what the page shows now – fit width counts as its scale */
  private step(by: 1 | -1) {
    let now = typeof this.zoom === "number" ? this.zoom : 1;
    if (this.zoom === "fit") {
      const sheet = this.querySelector<HTMLElement>(".ui-pdfv__sheet");
      const page = this.pages[this.current - 1];
      if (sheet && page?.width) now = sheet.offsetWidth / page.width;
    }
    const next = by > 0 ? ZOOMS.find((z) => z > now + 0.01) : [...ZOOMS].reverse().find((z) => z < now - 0.01);
    if (next !== undefined) this.setZoom(next);
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.isComposing || e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    let handled = true;
    if (e.key === "PageDown") this.go(this.current + 1);
    else if (e.key === "PageUp") this.go(this.current - 1);
    else if (e.key === "+" || e.key === "=") this.step(1);
    else if (e.key === "-" || e.key === "_") this.step(-1);
    else handled = false;
    if (handled) e.preventDefault();
  };

  /** ↑ ↓ Home End in a column of buttons with one tab stop */
  private onRove(e: KeyboardEvent, which: "list" | "thumbs", n: number) {
    const at = this.focusAt[which];
    const to = e.key === "ArrowDown" ? Math.min(n - 1, at + 1) : e.key === "ArrowUp" ? Math.max(0, at - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    this.focusAt = { ...this.focusAt, [which]: to };
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-rove="${which}"][data-i="${to}"]`)?.focus());
  }

  /** In scroll mode, the page in the middle of the view is the current one */
  private onScroll = () => {
    if (this.mode !== "scroll" || this.tracking) return;
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      const view = this.querySelector<HTMLElement>(".ui-pdfv__view");
      if (!view) return;
      const mid = view.getBoundingClientRect().top + view.clientHeight / 2;
      let page = this.current;
      for (const s of this.querySelectorAll<HTMLElement>(".ui-pdfv__sheet")) if (s.getBoundingClientRect().top <= mid) page = Number(s.dataset.page);
      if (page !== this.current && this.emit<PdfPageChange>("tc-page-change", { page }, { cancelable: true })) {
        this.tracking++;
        this.page = page;
        void this.updateComplete.then(() => this.tracking--);
      }
    });
  };
  private frame = 0;

  /* ---------- Render ---------- */

  private renderSheet(p: PdfPage, i: number) {
    const n = i + 1;
    const mine = this.sorted.map((h, k) => ({ h, n: k + 1 })).filter(({ h }) => h.page === n);
    const width = this.zoom === "fit" ? undefined : `${p.width * this.zoom}px`;
    const alt = p.alt ?? `Page ${n} of ${this.source ?? "the document"}`;
    const active = this.activeHighlight;
    const content = p.src
      ? html`<img class="ui-pdfv__img" src=${ifDefined(safeMediaUrl(p.src))} alt=${alt} draggable="false" decoding="async" />
          ${mine.map(({ h, n: k }) =>
            (h.rects ?? []).map(
              (r, j) => html`<div
                class="ui-pdfv__box"
                aria-hidden="true"
                data-tone=${h.tone ?? "accent"}
                data-hl=${ifDefined(j === 0 ? h.id : undefined)}
                data-n=${j === 0 ? `${k}${h.id === active && h.label ? ` · ${h.label}` : ""}` : ""}
                ?data-active=${h.id === active}
                style=${styleMap({ left: `${(r.x / p.width) * 100}%`, top: `${(r.y / p.height) * 100}%`, width: `${(r.w / p.width) * 100}%`, height: `${(r.h / p.height) * 100}%` })}
                @click=${() => this.pick(h.id)}
              ></div>`,
            ),
          )}`
      : html`<div class="ui-pdfv__text" role="document" aria-label=${alt}>
          ${(p.text ?? "").split(/\n\s*\n/).map((para) => html`<p>${marked(para, mine.map(({ h, n: k }) => ({ q: h.quote ?? "", h, n: k })), active)}</p>`)}
        </div>`;
    return html`<div class="ui-pdfv__sheet" data-page=${n} ?data-text=${!p.src} style=${styleMap({ aspectRatio: p.src ? `${p.width} / ${p.height}` : undefined, width, minHeight: p.src ? undefined : `${(p.height / p.width) * 100}cqi` })}>
      ${content}
    </div>`;
  }

  private renderBar() {
    const n = this.count;
    const at = this.current;
    const btn = (label: string, d: string, run: () => void, off: boolean, extra = "") =>
      html`<button type="button" class=${`ui-pdfv__icon-btn ${extra}`} aria-label=${label} title=${label} aria-disabled=${ifDefined(off ? "true" : undefined)} @click=${() => !off && run()}>${glyph(d)}</button>`;
    const zoomed = typeof this.zoom === "number" ? `${Math.round(this.zoom * 100)}%` : "Fit";
    return html`<div class="ui-pdfv__bar" role="toolbar" aria-label="Page and zoom" aria-controls=${`${this.uid}-view`}>
      ${btn("Previous page", ICONS.prev, () => this.go(at - 1), at <= 1)}
      <label class="ui-pdfv__jump"
        ><span class="ui-pdfv__sr">Page</span
        ><input
          class="ui-pdfv__page"
          inputmode="numeric"
          .value=${live(String(at))}
          aria-describedby=${`${this.uid}-of`}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && !e.isComposing && (e.target as HTMLInputElement).blur()}
          @change=${(e: Event) => {
            const input = e.target as HTMLInputElement;
            if (!this.go(Number(input.value) || at)) input.value = String(this.current);
          }}
      /></label>
      <span class="ui-pdfv__of" id=${`${this.uid}-of`}>of ${n}</span>
      ${btn("Next page", ICONS.next, () => this.go(at + 1), at >= n)}
      <span class="ui-pdfv__sep" aria-hidden="true"></span>
      ${btn("Zoom out", ICONS.out, () => this.step(-1), this.zoom !== "fit" && this.zoom <= ZOOMS[0])}
      <button type="button" class="ui-pdfv__zoom" aria-pressed=${this.zoom === "fit" ? "true" : "false"} @click=${() => this.setZoom(this.zoom === "fit" ? 1 : "fit")}>
        ${glyph(ICONS.fit)}<span><span class="ui-pdfv__sr">Fit to width, now </span>${zoomed}</span>
      </button>
      ${btn("Zoom in", ICONS.in, () => this.step(1), this.zoom !== "fit" && this.zoom >= ZOOMS[ZOOMS.length - 1])}
    </div>`;
  }

  private renderThumbs() {
    if (this.hideThumbnails || this.count < 2) return nothing;
    const at = this.current;
    const counts = new Map<number, number>();
    for (const h of this.highlights) counts.set(h.page, (counts.get(h.page) ?? 0) + 1);
    return html`<nav class="ui-pdfv__thumbs" aria-label="Pages" @keydown=${(e: KeyboardEvent) => this.onRove(e, "thumbs", this.count)}>
      ${this.pages.map((p, i) => {
        const c = counts.get(i + 1) ?? 0;
        return html`<button
          type="button"
          class="ui-pdfv__thumb"
          data-rove="thumbs"
          data-i=${i}
          tabindex=${i === clamp(this.focusAt.thumbs, 0, this.count - 1) ? 0 : -1}
          aria-current=${ifDefined(i + 1 === at ? "page" : undefined)}
          @focus=${() => (this.focusAt = { ...this.focusAt, thumbs: i })}
          @click=${() => this.go(i + 1)}
        >
          <span class="ui-pdfv__mini" style=${styleMap({ aspectRatio: `${p.width} / ${p.height}` })} aria-hidden="true"
            >${p.src ? html`<img src=${ifDefined(safeMediaUrl(p.src))} alt="" draggable="false" decoding="async" />` : html`<span class="ui-pdfv__lines"></span>`}</span
          >
          <span class="ui-pdfv__tn">${i + 1}${c ? html`<span class="ui-pdfv__tc"><span class="ui-pdfv__sr">, </span>${c}<span class="ui-pdfv__sr"> cited</span></span>` : nothing}</span>
        </button>`;
      })}
    </nav>`;
  }

  private renderList() {
    const list = this.sorted;
    if (!list.length) return nothing;
    const title = this.passagesLabel.replace("{n}", String(list.length));
    return html`<section class="ui-pdfv__list" aria-labelledby=${`${this.uid}-lt`}>
      <h4 class="ui-pdfv__lt" id=${`${this.uid}-lt`}>${list.length === 1 ? title.replace(/passages/, "passage") : title}</h4>
      <ol class="ui-pdfv__items" @keydown=${(e: KeyboardEvent) => this.onRove(e, "list", list.length)}>
        ${repeat(
          list,
          (h) => h.id,
          (h, i) => html`<li>
            <button
              type="button"
              class="ui-pdfv__item"
              data-rove="list"
              data-i=${i}
              data-tone=${h.tone ?? "accent"}
              tabindex=${i === clamp(this.focusAt.list, 0, list.length - 1) ? 0 : -1}
              aria-current=${ifDefined(h.id === this.activeHighlight ? "true" : undefined)}
              @focus=${() => (this.focusAt = { ...this.focusAt, list: i })}
              @click=${() => this.pick(h.id)}
            >
              <span class="ui-pdfv__n" aria-hidden="true">${i + 1}</span>
              <span class="ui-pdfv__it">
                <span class="ui-pdfv__il">${h.label ?? `Passage ${i + 1}`}<span class="ui-pdfv__ip"> · p. ${h.page}</span></span>
                ${h.quote ? html`<span class="ui-pdfv__iq">“${h.quote}”</span>` : nothing}
              </span>
            </button>
          </li>`,
        )}
      </ol>
    </section>`;
  }

  protected override render() {
    const clean = this.resolvedLook === "clean";
    const n = this.count;
    const head = cardHead({ icon: docIcon, title: this.heading, id: `${this.uid}-title`, subtitle: this.source ?? nothing });
    const shown = this.mode === "scroll" ? this.pages.map((p, i) => this.renderSheet(p, i)) : this.pages[this.current - 1] ? this.renderSheet(this.pages[this.current - 1], this.current - 1) : nothing;
    const body = html`<div class="ui-pdfv__body" @keydown=${this.onKey} ?data-thumbs=${!this.hideThumbnails && n > 1} ?data-list=${this.highlights.length > 0}>
      ${this.renderThumbs()}
      <div class="ui-pdfv__main">
        ${n ? this.renderBar() : nothing}
        <div class="ui-pdfv__view" id=${`${this.uid}-view`} tabindex="0" role="region" aria-label=${n ? `${this.heading}, page ${this.current} of ${n}` : this.heading} data-mode=${this.mode} @scroll=${this.onScroll}>
          ${n ? shown : html`<div class="ui-pdfv__empty">${glyph(ICONS.fit)}<span>No pages</span></div>`}
        </div>
      </div>
      ${this.renderList()}
    </div>`;
    return html`${clean ? html`<div class="ui-pdfv__card">${head}${body}</div>` : html`${head}<div class="ui-pdfv__card">${body}</div>`}
      <span class="ui-pdfv__sr" role="status">${this.said}</span>`;
  }

  static override css = pdfViewerCss;
}

if (!customElements.get("tc-pdf-viewer")) customElements.define("tc-pdf-viewer", TcPdfViewer);

declare global {
  interface HTMLElementTagNameMap {
    "tc-pdf-viewer": TcPdfViewer;
  }
}
