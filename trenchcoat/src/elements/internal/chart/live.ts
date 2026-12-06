/*
 * A streaming chart's helpers (Line Chart's `live`): the status region's voice, which says the newest value at most
 * once every few seconds, and the hold that keeps the drawing still while the pointer or focus is on the chart.
 */

/** Says the newest reading at once when it's been quiet long enough; otherwise holds it (the latest wins) until then */
export class LiveVoice {
  private text = "";
  private held: string | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private changed: () => void) {}

  /** What the status region says now */
  get said() {
    return this.text;
  }

  offer(text: string, everySeconds: number) {
    if (text === this.text) return;
    if (this.timer !== undefined) {
      this.held = text;
      return;
    }
    this.text = text;
    this.arm(everySeconds);
  }

  private arm(s: number) {
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.held === null) return;
      this.text = this.held;
      this.held = null;
      this.arm(s);
      this.changed();
    }, Math.max(0, s) * 1000);
  }

  stop() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.held = null;
  }
}

/**
 * Pointer over the plot or focus inside the chart holds the stream: `onHold(true)` when it starts, `onHold(false)`
 * when both have gone
 */
export function holdWhileAttended(host: HTMLElement, onHold: (held: boolean) => void) {
  let over = false;
  let focus = false;
  let was = false;
  const tell = () => {
    const now = over || focus;
    if (now !== was) onHold((was = now));
  };
  const listeners: [string, (e: Event) => void][] = [
    ["pointerover", (e) => ((over = !!(e.target as Element).closest?.(".tc-chart__plot")), tell())],
    ["pointerleave", () => ((over = false), tell())],
    ["focusin", () => ((focus = true), tell())],
    ["focusout", (e) => ((focus = host.contains((e as FocusEvent).relatedTarget as Node | null)), tell())],
  ];
  listeners.forEach(([t, f]) => host.addEventListener(t, f));
  return () => listeners.forEach(([t, f]) => host.removeEventListener(t, f));
}

/** The first index to keep so x spans `window` back from the last point, with one point before it to enter from */
export function windowStart(xnum: readonly number[], window: number | undefined, band: boolean) {
  const n = xnum.length;
  if (!window || window <= 0 || n < 2) return 0;
  if (band) return Math.max(0, n - Math.round(window));
  const lo = xnum[n - 1] - window;
  const i = xnum.findIndex((v) => v >= lo);
  return Math.max(0, i - 1);
}
