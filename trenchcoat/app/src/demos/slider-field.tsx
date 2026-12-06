import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

const STOPS = [
  { value: 0, label: "Precise" },
  { value: 1, label: "Balanced" },
  { value: 2, label: "Creative" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { SliderField } = ui;
  const [creativity, setCreativity] = useState<number | null>(1);
  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gap: 20 }}>
      <SliderField label="Temperature" defaultValue={0.7} min={0} max={2} step={0.01} ticks={0.5} />
      <SliderField label="Creativity" value={creativity} onChange={setCreativity} min={0} max={2} step={1} snap ticks={STOPS} />
      <p style={caption}>
        Drag Creativity and let go: it settles on the nearest stop, and the arrow keys go stop to stop.{" "}
        <button type="button" style={textButton} onClick={() => setCreativity(0)}>
          Set Precise
        </button>
      </p>
    </div>
  );
}
