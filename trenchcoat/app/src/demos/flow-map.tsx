import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { SALTMERE, SALTMERE_TOWNS } from "../../../src/elements/internal/demo-geo";
import { caption, textButton } from "../demo-kit";

/* Daily commuters between Saltmere's towns, an invented province: most head to the port, some the other way. “Show
   the weekend” swaps in Saturday's trips, when the flow turns toward the coast. */

const WEEKDAY = [
  { source: "harrow", target: "port-saltmere", value: 420 },
  { source: "port-saltmere", target: "harrow", value: 150 },
  { source: "fennick-cross", target: "port-saltmere", value: 610 },
  { source: "port-saltmere", target: "fennick-cross", value: 230 },
  { source: "kestrel", target: "port-saltmere", value: 180 },
  { source: "brindle", target: "port-saltmere", value: 260 },
  { source: "ivelford", target: "harrow", value: 90 },
  { source: "dunmarsh-end", target: "fennick-cross", value: 40 },
  { source: "northmoor-gate", target: "harrow", value: 30 },
];
const WEEKEND = [
  { source: "port-saltmere", target: "brindle", value: 340 },
  { source: "port-saltmere", target: "kestrel", value: 280 },
  { source: "harrow", target: "brindle", value: 120 },
  { source: "fennick-cross", target: "port-saltmere", value: 200 },
  { source: "ivelford", target: "harrow", value: 60 },
  { source: "harrow", target: "northmoor-gate", value: 70 },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { FlowMap } = ui;
  const [weekend, setWeekend] = useState(false);
  return (
    <div style={{ width: "100%", maxWidth: 760, display: "grid", gap: 8 }}>
      <FlowMap title="Commuters in Saltmere" description={weekend ? "Trips on a Saturday" : "Trips on a weekday"} regions={SALTMERE} places={SALTMERE_TOWNS} data={weekend ? WEEKEND : WEEKDAY} />
      <div style={{ ...caption, textAlign: "center" }}>
        Point at a town, or Tab to one and use the arrows.{" "}
        <button type="button" style={textButton} onClick={() => setWeekend(!weekend)}>
          {weekend ? "Show a weekday" : "Show the weekend"}
        </button>
      </div>
    </div>
  );
}
