import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost } from "lit";
import { PopoverController } from "../popover";

/*
 * The chart header's period switcher – "Last 30 days ▾" at the right of the header, beside ⋮. A chart given `periodOptions`
 * shows it; picking one fires tc-period-change, and the page swaps the chart's `data` for that period (the marks move
 * to the new values). It works like the ⋮ menu: the menu pattern's surface and rows, ↓ or ↑ on the button opens it,
 * arrows wrap, Home and End go to the ends, Escape closes back to the button, Tab closes and moves on; the chosen
 * period is checked (✓). The chart owns the state (`period`, controllable); this draws and drives the menu.
 */

/** One period a chart can show: `id` is what tc-period-change carries, `label` what the button and menu say */
export type ChartPeriod = { id: string; label: string };
/** Details of tc-period-change */
export type ChartPeriodChange = { period: string };

type Host = ReactiveControllerHost & HTMLElement;

/* check: Lucide (ISC, lucide.dev) */
const check = html`<svg class="tc-chart__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="M20 6 9 17l-5-5"></path>`}</svg>`;
/* chevron-down: Lucide (ISC, lucide.dev) */
const chevron = html`<svg class="tc-chart__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="m6 9 6 6 6-6"></path>`}</svg>`;

export class PeriodMenu implements ReactiveController {
  /** The menu is open */
  open = false;
  private from: "first" | "last" | "checked" = "checked";
  private readonly pop: PopoverController;

  constructor(
    private readonly host: Host,
    private readonly opts: {
      /** The periods, and the one showing */
      periods: () => readonly ChartPeriod[];
      current: () => string | undefined;
      /** A period was picked (the menu has closed and focus is back on the button) */
      pick: (id: string) => void;
    },
  ) {
    host.addController(this);
    this.pop = new PopoverController(host, {
      popover: () => host.querySelector<HTMLElement>(".tc-chart__period-menu"),
      anchor: () => this.button(),
      side: "bottom",
      align: "end",
      gap: 4,
      returnFocus: () => this.button(),
      initialFocus: () => {
        const items = this.items();
        return (this.from === "last" ? items.at(-1) : this.from === "first" ? items[0] : (items.find((b) => b.getAttribute("aria-checked") === "true") ?? items[0])) ?? null;
      },
      onClose: () => {
        this.open = false;
        host.requestUpdate();
      },
    });
  }

  hostConnected() {}

  /** The period showing: `current`, or the first when it isn't one of them */
  selected(): ChartPeriod | undefined {
    const list = this.opts.periods();
    return list.find((p) => p.id === this.opts.current()) ?? list[0];
  }

  private button() {
    return this.host.querySelector<HTMLElement>(".tc-chart__period");
  }
  private items() {
    return [...this.host.querySelectorAll<HTMLElement>(".tc-chart__period-menu [role='menuitemradio']")];
  }
  private show(from: "first" | "last" | "checked") {
    this.from = from;
    this.open = true;
    this.host.requestUpdate();
    this.pop.show({ focus: true });
  }
  private close(refocus: boolean) {
    this.open = false;
    if (this.pop.open) this.pop.close("api");
    this.host.requestUpdate();
    if (refocus) void this.host.updateComplete.then(() => this.button()?.focus());
  }
  private onButtonKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.show(e.key === "ArrowUp" ? "last" : "first");
    }
  };
  private onMenuKey = (e: KeyboardEvent) => {
    const items = this.items();
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      e.stopPropagation();
      this.close(e.key === "Escape");
    }
  };
  private choose(id: string) {
    this.close(true);
    if (id !== this.selected()?.id) this.opts.pick(id);
  }

  /** The button and, while open, its menu – nothing without periods. `name` is the button's accessible name prefix ("Period") */
  render(uid: string, name: string) {
    const list = this.opts.periods();
    const now = this.selected();
    if (!list.length || !now) return nothing;
    return html`<button type="button" class="tc-chart__period" aria-label=${`${name}: ${now.label}`} aria-haspopup="menu" aria-expanded=${this.open ? "true" : "false"} aria-controls=${`${uid}-period`}
        @click=${() => (this.open ? this.close(true) : this.show("checked"))} @keydown=${this.onButtonKey}
        ><span class="tc-chart__period-label">${now.label}</span>${chevron}</button
      >${this.open
        ? html`<div class="tc-pop tc-chart__period-menu" id=${`${uid}-period`} role="menu" aria-label=${name} @keydown=${this.onMenuKey}>
            ${list.map(
              (p) =>
                html`<button type="button" role="menuitemradio" tabindex="-1" class="tc-chart__menu-item" data-period=${p.id} aria-checked=${p.id === now.id ? "true" : "false"} @click=${() => this.choose(p.id)}>
                  <span>${p.label}</span>${p.id === now.id ? check : nothing}
                </button>`,
            )}
          </div>`
        : nothing}`;
  }
}

/* The button: quiet like ⋮, the label and a chevron; its menu shares the ⋮ menu's rows (.tc-chart__menu-item) */
export const periodCss = /* css */ `
.tc-chart__period { flex: none; display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-space-1-5) 0 var(--tc-space-2); border: 0; border-radius: var(--tc-control-radius-sm); background: none; color: var(--tc-text-secondary); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); white-space: nowrap; cursor: pointer; }
/* Level with ⋮, which is pinned level with the title: the aside keeps to the title's line rather than the header's middle */
[data-chart] > .tc-head:has(.tc-chart__period) > .tc-head__aside { align-self: flex-start; margin-top: calc((var(--tc-title-line-height) - var(--tc-control-h-sm)) / 2); }
.tc-chart__period:hover, .tc-chart__period[aria-expanded="true"] { background: var(--tc-menu-item-hover); color: var(--tc-text-primary); }
.tc-chart__period:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.tc-chart__chevron { width: var(--tc-space-3-5); height: var(--tc-space-3-5); }
.tc-chart__period-menu { display: grid; gap: var(--tc-space-0-5); }
.tc-chart__period-menu .tc-chart__menu-item { gap: var(--tc-space-3); }
.tc-chart__menu-item[aria-checked="true"] { color: var(--tc-menu-item-selected-fg); font-weight: var(--tc-font-weight-medium); }
.tc-chart__check { width: var(--tc-space-3-5); height: var(--tc-space-3-5); margin-left: auto; color: var(--tc-menu-item-selected-fg); }
`;
