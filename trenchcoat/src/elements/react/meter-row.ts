import * as React from "react";
import { RawMeterRow } from "./raw/meter-row";

export type { MeterRowLabels } from "../meter-row";
export { defaultMeterRowLabels } from "../meter-row";

/** A label, a percentage and a tiny bar on one line. The ref receives the element */
export const MeterRow = RawMeterRow;
export type MeterRowProps = React.ComponentProps<typeof MeterRow>;
