import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption } from "../demo-kit";

/* A fictional research institute's partner labs in each US state (made-up numbers; a few states have none on record),
   and the same map for an invented province's eight districts as a custom hex layout. Click a tile to select it. */

const STATES = "AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY".split(" ");
// Deterministic counts: larger research states get more labs; three are left without data
const BIG: Record<string, number> = { CA: 42, MA: 31, NY: 28, TX: 24, PA: 19, NC: 17, WA: 16, IL: 15, MD: 14, MI: 11, OH: 10, GA: 9, CO: 9 };
const LABS = STATES.filter((s) => !["WY", "ND", "AK"].includes(s)).map((region, i) => ({ region, value: BIG[region] ?? 1 + ((i * 7) % 8) }));

const PROVINCE = [
  { id: "NH", label: "Northhaven", row: 0, col: 1 },
  { id: "FW", label: "Fenwick", row: 0, col: 2 },
  { id: "AS", label: "Ashmoor", row: 1, col: 0 },
  { id: "CR", label: "Crestfall", row: 1, col: 1 },
  { id: "LV", label: "Lowvale", row: 1, col: 2 },
  { id: "BR", label: "Briarport", row: 2, col: 1 },
  { id: "TM", label: "Tamsin Reach", row: 2, col: 2 },
  { id: "SK", label: "Southkeep", row: 3, col: 1 },
];
const STATIONS = [
  { region: "NH", value: 4 },
  { region: "FW", value: 7 },
  { region: "AS", value: 2 },
  { region: "CR", value: 12 },
  { region: "LV", value: 6 },
  { region: "BR", value: 9 },
  { region: "TM", value: 3 },
  { region: "SK", value: 5 },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { TileGridMap } = ui;
  const [picked, setPicked] = useState<string | null>("MA");
  const name = (id: string | null) => (id ? (LABS.find((l) => l.region === id)?.value ?? "no") : null);
  return (
    <div style={{ width: "100%", maxWidth: 980, display: "grid", gap: 12 }}>
      <TileGridMap title="Partner labs by state" description="Labs in each state's network, 2026" data={LABS} selected={picked} onSelectedChange={setPicked} />
      <div style={{ ...caption, textAlign: "center" }}>
        {picked ? `${picked} selected: ${name(picked)} partner labs.` : "Click a state, or Tab in and use the arrows and Enter."}
      </div>
      <div style={{ maxWidth: 420, justifySelf: "center", width: "100%" }}>
        <TileGridMap title="Field stations" description="By district, an invented province" layout={PROVINCE} shape="hex" steps={4} data={STATIONS} />
      </div>
    </div>
  );
}
