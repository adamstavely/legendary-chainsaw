import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { SALTMERE, SALTMERE_TOWNS } from "../../../src/elements/internal/demo-geo";
import { caption, textButton } from "../demo-kit";

/* Saltmere's towns sized by how many people live there, shaped by kind of place, over the province's districts. A
   ferry quay sits right beside Port Saltmere, so the two gather into a bubble until you zoom in. Kestrel starts
   selected, with its card open. */

const TOWNS = [
  ...SALTMERE_TOWNS.map((t) => ({ name: t.name, lat: t.lat, lon: t.lon, value: t.people, category: t.kind })),
  { name: "Saltmere Quay", lat: 45.07, lon: -37.31, value: 6, category: "Port" },
];
// Ten years on: the ports grow, the villages shrink
const LATER = TOWNS.map((t) => ({ ...t, value: Math.round(t.value * (t.category === "Port" ? 1.3 : t.category === "Village" ? 0.8 : 1.05)) }));

export default function Demo({ ui }: { ui: typeof UI }) {
  const { SymbolMap } = ui;
  const [later, setLater] = useState(false);
  return (
    <div style={{ width: "100%", maxWidth: 760, display: "grid", gap: 8 }}>
      <SymbolMap title="Towns of Saltmere" description={later ? "Projected in ten years, thousands of people" : "Thousands of people"} regions={SALTMERE} data={later ? LATER : TOWNS} unit="k" defaultSelected="Kestrel" />
      <div style={{ ...caption, textAlign: "center" }}>
        Click the bubble by Port Saltmere to zoom in, or Ctrl-scroll and drag.{" "}
        <button type="button" style={textButton} onClick={() => setLater(!later)}>
          {later ? "Show today" : "Show in ten years"}
        </button>
      </div>
    </div>
  );
}
