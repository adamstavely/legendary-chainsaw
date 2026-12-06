import type * as UI from "../../../src/elements/react";
import { caption } from "../demo-kit";

const HELP = [
  ["Temperature", "Temperature changes sampling variability."],
  ["Top-p", "Top-p limits sampling to the likeliest tokens."],
  ["Max tokens", "The most tokens a reply may use."],
] as const;

export default function Demo({ ui }: { ui: typeof UI }) {
  const { Tooltip } = ui;
  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gap: 12, paddingTop: 48 }}>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
        {HELP.map(([name, text]) => (
          <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            {name}
            <Tooltip label={`About ${name.toLowerCase()}`} text={text} group="sampling-help" />
          </span>
        ))}
      </div>
      <p style={caption}>Rest on one help mark – it waits half a second – then slide along the row: the others open at once.</p>
    </div>
  );
}
