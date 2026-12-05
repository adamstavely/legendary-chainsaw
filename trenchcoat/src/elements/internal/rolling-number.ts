import type { ReactiveController, ReactiveControllerHost } from "lit";
import { easeOutQuart } from "../../internal/ease";
import { reducedMotion } from "../../internal/reduced-motion";

/*
 * A number that rolls to its target instead of jumping: Segmented Bar's headline total rolls to the hovered part and
 * back. One frame loop per host; the first frame's timestamp starts the clock (no clock read of our own). Reduced
 * motion, and a host that leaves the page, land on the target at once.
 */
export class RollingNumber implements ReactiveController {
  /** The value to draw now */
  value: number | null = null;
  private target: number | null = null;
  private frame = 0;
  constructor(
    private host: ReactiveControllerHost,
    private duration = 620,
  ) {
    host.addController(this);
  }
  /** Rolls to `to`; call it from willUpdate – a value seen for the first time is shown as it is */
  to(to: number) {
    if (to === this.target) return;
    this.target = to;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    const from = this.value;
    if (from === null || reducedMotion() || typeof requestAnimationFrame !== "function") {
      this.value = to;
      return;
    }
    let start = -1;
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / this.duration);
      this.value = from + (to - from) * easeOutQuart(t);
      this.frame = t < 1 ? requestAnimationFrame(step) : 0;
      this.host.requestUpdate();
    };
    this.frame = requestAnimationFrame(step);
  }
  hostDisconnected() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.target !== null) this.value = this.target;
  }
}
