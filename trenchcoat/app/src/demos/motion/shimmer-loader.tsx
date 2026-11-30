import { useState } from "react";
import type * as UI from "../../../../src/elements/react";

/* The lab's instrument log loads on demand: “Fast load” answers in 100 ms, before the lines would show, so nothing
   flashes; “Slow load” takes two seconds, so the lines stand in and then cross-fade to the entries */
const LOG = ["Spectrometer calibrated – 09:12", "Microscope slides 14–22 imaged – 10:40", "Sequencer run 318 queued – 11:05"];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { Skeleton, ShimmerText, ShimmerFade } = ui;
  const [loading, setLoading] = useState(false);
  const [loads, setLoads] = useState(0);
  const load = (ms: number) => {
    setLoading(true);
    window.setTimeout(() => {
      setLoads((n) => n + 1);
      setLoading(false);
    }, ms);
  };
  return (
    <div style={{ width: "100%", maxWidth: 420, display: "grid", gap: 20 }}>
      <div
        style={{
          borderRadius: "var(--tc-card-radius, 16px)",
          padding: 16,
          background: "var(--tc-surface-raised, light-dark(#ffffff, #19191b))",
          boxShadow: "var(--tc-shadow-raised, 0 0 0 1px light-dark(#ececec, #2a2a2e), 0 1px 2px light-dark(rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.4)))",
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Skeleton circle width={40} />
          <div style={{ flex: 1, display: "grid", gap: 8 }}>
            <Skeleton width="45%" height={12} />
            <Skeleton width="30%" height={10} />
          </div>
        </div>
        <Skeleton height={140} radius={10} />
        <div style={{ display: "grid", gap: 8 }}>
          <Skeleton />
          <Skeleton />
          <Skeleton width="70%" />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Skeleton width={72} height={28} radius={8} />
          <Skeleton width={72} height={28} radius={8} />
        </div>
      </div>
      <div style={{ fontSize: "var(--tc-font-size-lg-plus, 15px)", fontWeight: "var(--tc-font-weight-medium, 500)" }}>
        <ShimmerText>Thinking…</ShimmerText>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <ShimmerFade loading={loading} lines={3} style={{ minHeight: 72 }}>
          <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6, fontSize: "var(--tc-font-size-md, 14px)", color: "var(--tc-text-primary, light-dark(#171717, #f5f5f5))" }}>
            {LOG.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </ShimmerFade>
        <div style={{ display: "flex", gap: 8, fontSize: "var(--tc-font-size-sm, 13px)", color: "var(--tc-text-muted, light-dark(#646464, #9a9aa1))", alignItems: "center" }}>
          <button type="button" disabled={loading} onClick={() => load(100)}>
            Fast load
          </button>
          <button type="button" disabled={loading} onClick={() => load(2000)}>
            Slow load
          </button>
          <span aria-live="polite">{loading ? "Loading the log…" : loads ? `Loaded ${loads} time${loads === 1 ? "" : "s"}` : ""}</span>
        </div>
      </div>
    </div>
  );
}
