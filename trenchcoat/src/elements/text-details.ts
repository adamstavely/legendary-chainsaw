import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { TcElement } from "./internal/base";
import { InlineCard, InlineLookups, firstOfOverlaps, sayAgain, type LookupEntry, type LookupHooks } from "./internal/inline-details";
import { marks } from "./internal/selection";
import { copyText } from "./internal/util";
import { defaultGeoEmbedSrc, defaultGeoProviders, type GeoProvider } from "./geo-location";
import { sharedCss, type CardCtx, type CardOut } from "./internal/text-details/shared";
import { defaultEntityKindLabels, entityCard, entityCss, entityKinds, entitySaid, findEntities, isEntityInfo, type EntityInfo, type EntityKind, type EntityMatch } from "./internal/text-details/entity";
import { defaultIdentifierKindLabels, findIdentifiers, identifierCard, identifierCss, identifierSaid, isIdentifierInfo, type IdentifierInfo, type IdentifierKind, type IdentifierMatch } from "./internal/text-details/identifier";
import { coordinateCard, coordinateCss, coordinateSaid, findCoordinates, isCoordinatePlace, MapFrame, type CoordinateEmbed, type CoordinateMatch, type CoordinatePlace } from "./internal/text-details/coordinate";
import { defaultTimeDetailsLabels, findTimes, readerZone, timeCss, timeDescription, timeLocal, timeTip, type FindTimesOptions, type TimeDetailsLabels, type TimeMatch } from "./internal/text-details/time";
import { findIsbns, isbnCard, isbnCss, isbnSaid, isIsbnBook, type IsbnBook, type IsbnMatch } from "./internal/text-details/isbn";

export { defaultEntityKindLabels, entityKinds, findEntities, phoneCountry } from "./internal/text-details/entity";
export type { EntityInfo, EntityKind, EntityMatch } from "./internal/text-details/entity";
export { defaultIdentifierKindLabels, findIdentifiers, identifierKinds, ipRange } from "./internal/text-details/identifier";
export type { IdentifierInfo, IdentifierKind, IdentifierMatch, IdentifierSeverity, IpRange } from "./internal/text-details/identifier";
export { findCoordinates, parseCoordinate } from "./internal/text-details/coordinate";
export type { Coordinate, CoordinateEmbed, CoordinateMatch, CoordinateNotation, CoordinatePlace } from "./internal/text-details/coordinate";
export { defaultTimeDetailsLabels, findTimes, timeZoneAbbreviations } from "./internal/text-details/time";
export type { FindTimesOptions, TimeDetailsLabels, TimeMatch } from "./internal/text-details/time";
export { findIsbns, isValidIsbn, parseIsbn } from "./internal/text-details/isbn";
export type { IsbnBook, IsbnMatch, IsbnParts } from "./internal/text-details/isbn";

/*
 * <tc-text-details> – the things worth knowing more about in a passage of text, found, checked and marked, so a reader
 * can hover one for its card: contact details (email addresses, phone numbers, links, @handles), identifiers (DOIs, IP
 * addresses, file hashes, CVE ids, parcel tracking numbers), coordinates, ISBNs and times written with a zone. One
 * element covers every kind, so a passage with all of them is one element. Lookalikes – dates, versions, prices, ids,
 * numbers that fail a check digit – stay plain text.
 *
 *   <tc-text-details .text=${report} .resolve=${(kind, value, signal) => intel.lookup(kind, value, { signal })}></tc-text-details>
 *
 * Each kind brings its card: an address's domain and Write email; a number's country and Call; a link's host and path
 * and Open; an identifier's normalised value, range, algorithm, year or carrier and its doi.org / NVD links; a place,
 * both notations, "Open in" mapping links and a map behind Show map; a book's cover, authors and both ISBN forms. All
 * have Copy, and show whatever the app knows. A time's card is a tooltip instead: the time in the reader's zone (and the
 * day, when it differs), with nothing to look up.
 *
 * The component never calls a network by itself. What the app knows comes from `resolve(kind, value, signal, match)`
 * (details, null for none, or a promise of either), or a cancelable tc-lookup event whose detail has
 * `respondWith(details | promise)`. The event fires first; preventing it without responding means there's nothing
 * more to show. Answers are cached by kind and value for the element's life (`clearCache()` forgets them); failures
 * aren't cached – the card offers Retry. The map is an embed from another site, so it waits behind Show map.
 *
 * `kinds` limits what's found (all of them by default); where two overlap, the earlier in `textDetailsKinds` wins (a
 * link beats the address inside it). `trigger` picks what opens a card: "both" (the default) – hover, focus and
 * right-click; "hover" – hover and focus; "contextmenu" – right-click (or the Menu key / Shift + F10) and Enter. A
 * time's tooltip always opens on hover and focus.
 *
 * Keyboard. Each mark is in the tab order. Focus opens its card (unless `trigger` is "contextmenu"); Tab or Enter moves
 * into the card, Shift + Tab from its first control goes back to the mark, Tab from its last moves on to the next
 * mark; the Menu key or Shift + F10 opens the card and moves into it; Esc closes the card and returns focus to the
 * mark. A time is described by the words its tooltip shows. Results are announced in a polite status region.
 *
 * Standard tints each mark with a soft accent fill and a solid underline; Clean marks with a dotted underline only.
 * Identifiers are set in the monospace face; times get a dotted underline in both.
 */

/** Every kind it can find */
export type TextDetailsKind = EntityKind | IdentifierKind | "coordinate" | "time" | "isbn";
/** Something found in text: where (UTF-16 offsets, `end` exclusive), as written, its kind and value, and the kind's own facts */
export type TextDetailsMatch =
  | EntityMatch
  | IdentifierMatch
  | (CoordinateMatch & { kind: "coordinate"; /** "latitude,longitude" */ value: string })
  | (TimeMatch & { kind: "time"; /** The instant, as an ISO string */ value: string })
  | (IsbnMatch & { kind: "isbn"; /** The ISBN-13 */ value: string });
/** What the app knows: contact details, an identifier's details, a place or a book */
export type TextDetailsInfo = EntityInfo | IdentifierInfo | CoordinatePlace | IsbnBook;
/** Supplies details: the details, null or undefined for none, or a promise of either. Throw (or reject) when the lookup failed */
export type TextDetailsResolver = (kind: TextDetailsKind, value: string, signal: AbortSignal, match: TextDetailsMatch) => TextDetailsInfo | null | undefined | Promise<TextDetailsInfo | null | undefined>;
/** tc-lookup: what to look up (the whole match too), a signal that aborts when the element leaves the page, and `respondWith()` */
export type TextDetailsLookupDetail = { kind: TextDetailsKind; value: string; text: string; match: TextDetailsMatch } & LookupHooks<TextDetailsInfo>;
/** tc-copy: the text being copied, its kind, and which form ("value", "decimal", "dms", "isbn13", "isbn10") */
export type TextDetailsCopyDetail = { text: string; kind: TextDetailsKind; form: string };
/** tc-open: a link in the card is about to open; `provider` for a coordinate's "Open in" links */
export type TextDetailsOpenDetail = { kind: TextDetailsKind; value: string; url: string; provider?: GeoProvider };
/** tc-open-change: what the open card is for, or null when it closed */
export type TextDetailsOpenChange = { open: TextDetailsMatch | null };
/** What opens a card: hover and focus, right-click, or both */
export type TextDetailsTrigger = "both" | "hover" | "contextmenu";

/** Every kind, in the order overlapping matches are settled */
export const textDetailsKinds: readonly TextDetailsKind[] = ["url", "email", "handle", "doi", "cve", "tracking", "isbn", "time", "coordinate", "ip", "hash", "phone"];
/** What each kind is called on its card and in its mark's description */
export const defaultTextDetailsKindLabels: Record<TextDetailsKind, string> = { ...defaultEntityKindLabels, ...defaultIdentifierKindLabels, coordinate: "Place", time: "Time", isbn: "Book" };

type Family = "entity" | "identifier" | "coordinate" | "time" | "isbn";
const familyOf = (k: TextDetailsKind): Family =>
  k === "coordinate" || k === "time" || k === "isbn" ? k : (entityKinds as readonly string[]).includes(k) ? "entity" : "identifier";
const VALID: Record<Family, (d: unknown) => boolean> = { entity: isEntityInfo, identifier: isIdentifierInfo, coordinate: isCoordinatePlace, isbn: isIsbnBook, time: () => false };

/**
 * Every match in `text`, in order: contact details, identifiers, coordinates, times with a zone and ISBNs. `kinds`
 * limits which are returned; overlaps are settled with every kind in play first, the earlier in `textDetailsKinds`
 * winning. `opts` says which day times without a date fall on.
 */
export function findTextDetails(text: string, kinds: readonly TextDetailsKind[] = textDetailsKinds, opts: FindTimesOptions = {}): TextDetailsMatch[] {
  const s = String(text ?? "");
  const want = new Set(kinds);
  const all: TextDetailsMatch[] = [
    ...findEntities(s),
    ...findIdentifiers(s),
    ...findCoordinates(s).map((m) => ({ ...m, kind: "coordinate" as const, value: `${m.latitude},${m.longitude}` })),
    ...findTimes(s, opts).map((m) => ({ ...m, kind: "time" as const, value: new Date(m.at).toISOString() })),
    ...findIsbns(s).map((m) => ({ ...m, kind: "isbn" as const, value: m.isbn13 })),
  ];
  const rank = (k: TextDetailsKind) => textDetailsKinds.indexOf(k);
  return firstOfOverlaps(all.sort((a, b) => rank(a.kind) - rank(b.kind) || a.start - b.start)).filter((m) => want.has(m.kind));
}

/** The cache key: kind and value (a position to six places) */
const keyOf = (m: { kind: TextDetailsKind; value: string }) =>
  `${m.kind}:${m.kind === "coordinate" ? m.value.split(",").map((n) => Number(n).toFixed(6)).join(",") : m.value.toLowerCase()}`;
let instances = 0;

/**
 * Contact details, identifiers, coordinates, ISBNs and times in text, marked: hover, focus or right-click one for its card – what it is, Copy, links and what the app knows.
 * @tag tc-text-details
 * @fires tc-lookup - A card needs details ({ kind, value, text, match, signal, respondWith }: TextDetailsLookupDetail); cancelable – call respondWith() with the details (or a promise), or prevent it without responding for "nothing more known"
 * @fires tc-copy - Copy was pressed ({ text, kind, form }: TextDetailsCopyDetail); cancelable – prevent it to copy your own way
 * @fires tc-open - A link in the card is about to open ({ kind, value, url, provider }: TextDetailsOpenDetail); cancelable – prevented, the link doesn't open
 * @fires tc-open-change - A card opened or closed ({ open }: TextDetailsOpenChange; null when closed)
 */
export class TcTextDetails extends TcElement {
  static override ui = "txd";

  /** The text to find things in: plain text, shown as written (line breaks kept) */
  @property() accessor text = "";
  /** Which kinds to find (all by default): "email", "phone", "url", "handle", "doi", "ip", "hash", "cve", "tracking", "coordinate", "time", "isbn" */
  @property({ attribute: false }) accessor kinds: TextDetailsKind[] = [...textDetailsKinds];
  /** Supplies details for a match – details, null for none, or a promise; used when no tc-lookup listener responds */
  @property({ attribute: false }) accessor resolve: TextDetailsResolver | undefined = undefined;
  /** What opens a card: "both" (hover, focus and right-click), "hover" (hover and focus) or "contextmenu" (right-click, Menu key, Enter) */
  @property() accessor trigger: TextDetailsTrigger = "both";
  /** How long the pointer rests on a mark before its card opens, ms */
  @property({ type: Number, attribute: "hover-delay" }) accessor hoverDelay = 300;
  /** What each kind is called on its card, merged over the defaults */
  @property({ attribute: false }) accessor kindLabels: Partial<Record<TextDetailsKind, string>> = {};
  /** What the card says when the app knows nothing more */
  @property({ attribute: "not-found-text" }) accessor notFoundText = "Nothing more known.";
  /** What the card says when the lookup failed */
  @property({ attribute: "error-text" }) accessor errorText = "Couldn't load the details.";
  /** Coordinates: decimal places shown in decimal notation */
  @property({ type: Number }) accessor precision = 5;
  /** Coordinates: the zoom for mapping links and the map, 1–19 */
  @property({ type: Number }) accessor zoom = 14;
  /** Coordinates: mapping tools for "Open in" – URL templates with {lat} {lng} {zoom} {label}; empty hides the links */
  @property({ attribute: false }) accessor providers: GeoProvider[] = defaultGeoProviders;
  /** Coordinates: the map – "click" waits behind Show map; "off" shows none */
  @property() accessor embed: CoordinateEmbed = "click";
  /** Coordinates: the map's address template – {lat} {lng} {zoom} {bbox} – OpenStreetMap's embed by default */
  @property({ attribute: "embed-src" }) accessor embedSrc = defaultGeoEmbedSrc;
  /** Times: the day times written without a date fall on, "YYYY-MM-DD"; by default today in the zone each is written in */
  @property() accessor date: string | undefined = undefined;
  /** Times: the time now, epoch ms – today is taken from it when `date` isn't given; by default the element's own clock */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** Times: the reader's time zone, an IANA name such as "Europe/Berlin"; by default the browser's */
  @property({ attribute: "time-zone" }) accessor timeZone: string | undefined = undefined;
  /** Times: the language for times and dates, e.g. "en-GB"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** Times: the words the tooltip uses, merged over the defaults */
  @property({ attribute: false }) accessor timeLabels: Partial<TimeDetailsLabels> = {};

  /** @internal The open card's mark (index into `detected`), or -1 */
  @state() accessor openAt = -1;
  /** @internal Bumped when the cache changes */
  @state() accessor version = 0;
  /** @internal The form just copied, for the check mark */
  @state() accessor copied = "";
  /** @internal The map was asked for in the open card */
  @state() accessor mapShown = false;
  /** @internal What the status region says */
  @state() accessor said = "";
  /** @internal The clock read when the element joined the page */
  @state() accessor clock = 0;

  private readonly uid = `tc-txd${++instances}`;
  /** The browser's time zone, read when the element joins the page */
  private home = "UTC";
  private found: TextDetailsMatch[] = [];
  private foundFor: string | null = null;
  private readonly lookups = new InlineLookups<TextDetailsInfo>(
    () => this.version++,
    (d, key): d is TextDetailsInfo => VALID[familyOf(key.slice(0, key.indexOf(":")) as TextDetailsKind)](d),
  );
  private readonly frame = new MapFrame("txd");
  private copiedTimer = 0;

  private readonly card = new InlineCard(this, {
    prefix: "txd",
    count: () => this.detected.length,
    hoverDelay: () => this.hoverDelay,
    menu: () => this.trigger !== "hover",
    kind: () => (this.detected[this.openAt]?.kind === "time" ? "tooltip" : "dialog"),
    opened: (i) => {
      const m = this.detected[i];
      this.copied = "";
      this.mapShown = false;
      this.emit<TextDetailsOpenChange>("tc-open-change", { open: m });
      void this.lookup(m);
    },
    closed: () => {
      this.copied = "";
      this.mapShown = false;
      this.emit<TextDetailsOpenChange>("tc-open-change", { open: null });
    },
  });
  private get pop() {
    return this.card.pop;
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.now === undefined) this.clock = Date.now();
    this.home = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    // Back on the page with a card open: the lookup that leaving aborted is asked again
    const m = this.openAt >= 0 ? this.detected[this.openAt] : undefined;
    if (m) void this.lookup(m);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.lookups.abortAll();
    clearTimeout(this.copiedTimer);
  }

  /** What was found in `text`, in order */
  get detected(): TextDetailsMatch[] {
    const now = this.now ?? this.clock;
    const sig = `${this.kinds.join(",")}\n${this.date ?? ""}\n${now}\n${this.text}`;
    if (this.foundFor !== sig) {
      this.found = findTextDetails(this.text, this.kinds, { date: this.date, now });
      this.foundFor = sig;
    }
    return this.found;
  }

  /** Forgets cached details – one match's ({ kind, value }), or all of them – so the next card asks again */
  clearCache(match?: { kind: TextDetailsKind; value: string }) {
    this.lookups.forget(match ? keyOf(match) : undefined);
  }

  /** Opens the card for the match at `index` in `detected`, pinned open; focus stays where it is */
  openCard(index = 0) {
    this.card.open(index, { pin: true });
  }

  /** Closes the open card, if any */
  closeCard() {
    this.card.close();
  }

  private label(kind: TextDetailsKind) {
    return this.kindLabels[kind] ?? defaultTextDetailsKindLabels[kind];
  }

  private get labels(): TimeDetailsLabels {
    return { ...defaultTimeDetailsLabels, ...this.timeLabels };
  }

  /* ---------- Looking up ---------- */

  private async lookup(m: TextDetailsMatch) {
    if (m.kind === "time") return;
    const key = keyOf(m);
    const entry = await this.lookups.run(
      key,
      (hooks) => this.emit<TextDetailsLookupDetail>("tc-lookup", { kind: m.kind, value: m.value, text: m.text, match: m, ...hooks }, { cancelable: true }),
      (signal) => this.resolve?.(m.kind, m.value, signal, m) ?? null,
    );
    const now = this.detected[this.openAt];
    if (!entry || !now || keyOf(now) !== key) return;
    if (entry.status === "error") this.say(this.errorText);
    else if (entry.status === "done") this.say(entry.data ? this.saidOf(m, entry.data) || "Details loaded" : this.notFoundText);
  }

  private saidOf(m: TextDetailsMatch, d: TextDetailsInfo) {
    const f = familyOf(m.kind);
    if (f === "entity") return entitySaid(d as EntityInfo);
    if (f === "identifier") return identifierSaid(d as IdentifierInfo);
    if (f === "coordinate") return coordinateSaid(d as CoordinatePlace);
    return isbnSaid(d as IsbnBook);
  }

  private retry(m: TextDetailsMatch) {
    this.lookups.forget(keyOf(m));
    this.say("Trying again…");
    void this.lookup(m);
  }

  /** A trailing space makes a repeated message count as new for screen readers */
  private say(text: string) {
    this.said = sayAgain(this.said, text);
  }

  private async copy(m: TextDetailsMatch, text: string, form: string, name: string) {
    if (!this.emit<TextDetailsCopyDetail>("tc-copy", { text, kind: m.kind, form }, { cancelable: true })) return;
    const ok = await copyText(text);
    this.say(ok ? `Copied ${name}` : `Couldn't copy – select ${text} and press Ctrl+C`);
    if (!ok) return;
    this.copied = form;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = window.setTimeout(() => (this.copied = ""), 1600);
  }

  private onOpen(e: MouseEvent, m: TextDetailsMatch, url: string, provider?: GeoProvider) {
    if (!this.emit<TextDetailsOpenDetail>("tc-open", { kind: m.kind, value: m.value, url, ...(provider ? { provider } : {}) }, { cancelable: true })) e.preventDefault();
  }

  /* ---------- Render ---------- */

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    // What's found changed under an open card: close it if what it was for went away
    if ((changed.has("text") || changed.has("kinds") || changed.has("date") || changed.has("now")) && this.openAt >= 0) {
      const was = this.found[this.openAt];
      const now = this.detected[this.openAt];
      if (!was || !now || keyOf(was) !== keyOf(now) || was.start !== now.start) {
        if (this.pop.open) this.pop.close("anchor-gone");
        this.card.closed();
      }
    }
  }

  private local(m: TimeMatch) {
    return timeLocal(m, { zone: readerZone(this.timeZone), home: this.home, locale: this.locale, labels: this.labels });
  }

  private renderCard() {
    const m = this.detected[this.openAt];
    if (!this.pop.open || !m) return nothing;
    if (m.kind === "time")
      return html`<div class="tc-pop ui-txd__pop" role="tooltip" aria-hidden="true" data-kind="time" data-family="time">${timeTip("txd", this.local(m), this.labels)}</div>`;
    const entry: LookupEntry<TextDetailsInfo> = this.lookups.get(keyOf(m)) ?? { status: "loading" };
    const info = entry.status === "done" ? entry.data : null;
    const c: CardCtx = {
      p: "txd",
      uid: this.uid,
      label: this.label(m.kind),
      entry,
      info,
      copied: this.copied,
      copy: (text, form, name) => void this.copy(m, text, form, name),
      retry: () => this.retry(m),
      open: (e, url, provider) => this.onOpen(e, m, url, provider),
      notFoundText: this.notFoundText,
      errorText: this.errorText,
    };
    const family = familyOf(m.kind);
    let out: CardOut;
    if (m.kind === "coordinate")
      out = coordinateCard(m, c, { precision: this.precision, zoom: this.zoom, providers: this.providers, embed: this.embed, embedSrc: this.embedSrc, mapShown: this.mapShown, showMap: () => (this.mapShown = true), frame: this.frame });
    else if (m.kind === "isbn") out = isbnCard(m, c);
    else if (family === "entity") out = entityCard(m as EntityMatch, c);
    else out = identifierCard(m as IdentifierMatch, c);
    return html`<div
      class="tc-pop ui-txd__pop"
      role="dialog"
      aria-label=${ifDefined(out.label)}
      aria-labelledby=${ifDefined(out.labelledby)}
      aria-busy=${entry.status === "loading" ? "true" : "false"}
      data-kind=${m.kind}
      data-family=${family}
      data-status=${entry.status === "done" && !info ? "empty" : entry.status}
    >
      ${out.body}
    </div>`;
  }

  protected override render() {
    void this.version;
    const list = this.detected;
    const kinds = [...new Set(list.filter((m) => m.kind !== "time").map((m) => m.kind))];
    const body = marks(this.text, list, (seg) => {
      const i = list.indexOf(seg.ranges[0]);
      const m = list[i];
      const open = this.openAt === i && this.pop.open;
      if (m.kind === "time")
        return html`<time
          class="ui-txd__mark"
          tabindex="0"
          datetime=${m.value}
          data-i=${i}
          data-kind="time"
          aria-describedby=${`${this.uid}-d${i}`}
          ?data-open=${open}
          @pointerenter=${(e: PointerEvent) => this.pop.hoverEnter(e, () => this.card.open(i))}
          @pointerleave=${this.pop.hoverLeave}
          @click=${(e: MouseEvent) => this.card.onMarkClick(e, i)}
          @focus=${() => (this.openAt !== i || !this.pop.open) && this.card.open(i)}
        >${seg.text}</time>`;
      const hover = this.trigger !== "contextmenu";
      return html`<button
        type="button"
        class="ui-txd__mark"
        data-i=${i}
        data-kind=${m.kind}
        data-family=${familyOf(m.kind)}
        aria-haspopup="dialog"
        aria-expanded=${open ? "true" : "false"}
        aria-describedby=${`${this.uid}-hint-${m.kind}`}
        ?data-open=${open}
        @pointerenter=${(e: PointerEvent) => hover && this.pop.hoverEnter(e, () => this.card.open(i))}
        @pointerleave=${this.pop.hoverLeave}
        @click=${(e: MouseEvent) => this.card.onMarkClick(e, i)}
        @contextmenu=${(e: MouseEvent) => this.card.onMarkMenu(e, i)}
        @keydown=${(e: KeyboardEvent) => this.card.onMarkKey(e, i)}
        @focus=${() => hover && (this.openAt !== i || !this.pop.open) && this.card.open(i)}
      >${seg.text}</button>`;
    });
    const how = this.trigger === "contextmenu" ? "Enter or the Menu key opens them" : "Tab moves into them";
    const yours = this.labels.yours;
    return html`<div class="ui-txd__text">${body}</div>
      ${this.renderCard()}
      ${kinds.map((k) => html`<span class="tc-sr-only" id=${`${this.uid}-hint-${k}`}>${this.label(k)} details. ${how}</span>`)}
      ${list.map((m, i) => (m.kind === "time" ? html`<span class="tc-sr-only" id=${`${this.uid}-d${i}`}>${timeDescription(this.local(m), yours)}</span>` : nothing))}
      <span class="tc-sr-only" role="status">${this.said}</span>`;
  }

  static override css =
    /* css */ `
[data-ui="txd"] {
  --tc-txd-map-h: 160px;
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-lg);
  line-height: var(--tc-line-height-relaxed);
  color: var(--tc-text-primary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="txd"] *, .ui-txd__pop *, .ui-txd__pop *::before, .ui-txd__pop *::after { box-sizing: border-box; }
:where([data-ui="txd"]) button:not(.tc-btn-sm) { margin: 0; padding: 0; border: 0; background: none; font: inherit; letter-spacing: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="txd"]) :is(p, dl, dd, ul) { margin: 0; padding: 0; }
:where([data-ui="txd"]) ul { list-style: none; }
[data-ui="txd"] :is(button, a, [tabindex]):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-txd__text { white-space: pre-wrap; overflow-wrap: break-word; }
/* ----- The marks ----- */
.ui-txd__mark { display: inline; padding: 0 var(--tc-space-0-5); border-radius: var(--tc-radius-2xs); color: var(--tc-accent-text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; overflow-wrap: anywhere; box-decoration-break: clone; -webkit-box-decoration-break: clone; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), text-decoration-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-txd__mark:is([data-kind="phone"], [data-kind="isbn"]) { font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-txd__mark[data-kind="coordinate"] { font-variant-numeric: tabular-nums; }
.ui-txd__mark[data-family="identifier"] { font-family: var(--tc-font-mono); word-break: break-all; }
:where([data-look="standard"], [data-look="standard"] *).ui-txd__mark { background: var(--tc-accent-subtle); text-decoration-color: color-mix(in srgb, var(--tc-accent-text) 45%, transparent); }
:where([data-look="standard"], [data-look="standard"] *).ui-txd__mark:is(:hover, [data-open]) { background: var(--tc-accent-highlight); text-decoration-color: currentColor; }
:where([data-look="clean"], [data-look="clean"] *).ui-txd__mark { padding: 0; text-decoration-style: dotted; text-decoration-thickness: 1.5px; text-decoration-color: color-mix(in srgb, var(--tc-accent-text) 60%, transparent); }
:where([data-look="clean"], [data-look="clean"] *).ui-txd__mark:is(:hover, [data-open]) { background: var(--tc-accent-subtle); text-decoration-color: currentColor; }
.ui-txd__mark:focus-visible { outline-offset: 1px; }
/* ----- The card (internal/popover.ts places it; internal/text-details/ draws each kind's) ----- */
.tc-pop.ui-txd__pop { display: grid; gap: var(--tc-space-3); width: 340px; padding: var(--tc-space-3); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-snug); text-align: left; -webkit-font-smoothing: antialiased; }
@media (forced-colors: active) {
  .ui-txd__mark { forced-color-adjust: none; color: LinkText; background: none; text-decoration-color: LinkText; }
  .ui-txd__mark:is(:hover, [data-open]) { outline: 2px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="txd"] *, .ui-txd__pop, .ui-txd__pop * { animation: none !important; transition: none !important; }
}
` +
    sharedCss("txd") +
    entityCss("txd") +
    identifierCss("txd") +
    coordinateCss("txd") +
    isbnCss("txd") +
    timeCss("txd");
}

if (!customElements.get("tc-text-details")) customElements.define("tc-text-details", TcTextDetails);

declare global {
  interface HTMLElementTagNameMap {
    "tc-text-details": TcTextDetails;
  }
}
