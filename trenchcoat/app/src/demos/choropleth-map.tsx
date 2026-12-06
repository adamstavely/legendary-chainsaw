import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { SALTMERE } from "../../../src/elements/internal/demo-geo";
import { caption, textButton } from "../demo-kit";

/* Saltmere, an invented coastal province: the share of homes on fast broadband in each district, or how far each
   moved since last year. Eastwick hasn't reported. Harrowmere starts selected; point at a district, or Tab in and use
   the arrows to move between neighbours. */

const SHARE: Record<string, number> = {
  northmoor: 42, larkspur: 55, copperfold: 61, "kestrel-point": 78,
  "ivel-downs": 38, harrowmere: 66, fennick: 71, gullhaven: 92,
  "marrow-fen": 24, dunmarsh: 31, "brindle-bay": 84,
};
const CHANGE: Record<string, number> = {
  northmoor: -3, larkspur: 4, copperfold: 6, "kestrel-point": 9,
  "ivel-downs": -6, harrowmere: 2, fennick: 5, gullhaven: 12,
  "marrow-fen": -9, dunmarsh: -2, "brindle-bay": 7,
};

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ChoroplethMap } = ui;
  const [change, setChange] = useState(false);
  const [selected, setSelected] = useState<string | null>("harrowmere");
  const values = change ? CHANGE : SHARE;
  const data = Object.entries(values).map(([region, value]) => ({ region, value }));
  const name = SALTMERE.features.find((f) => f.id === selected)?.properties?.name;
  return (
    <div style={{ width: "100%", maxWidth: 820, display: "grid", gap: 8 }}>
      <ChoroplethMap
        title="Fast broadband in Saltmere"
        description={change ? "Change since last year, in points" : "Share of homes, by district"}
        regions={SALTMERE}
        data={data}
        unit={change ? " pts" : "%"}
        scale={change ? "diverging" : "sequential"}
        steps={change ? 6 : 5}
        selected={selected}
        onRegionSelect={setSelected}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {name ? `${name} is selected. ` : "Click a district to select it. "}
        <button type="button" style={textButton} onClick={() => setChange(!change)}>
          {change ? "Show the share" : "Show the change since last year"}
        </button>
      </div>
    </div>
  );
}
