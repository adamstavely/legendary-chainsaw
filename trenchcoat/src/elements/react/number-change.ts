import * as React from "react";
import { RawNumberChange } from "./raw/number-change";

export type { NumberChangeDirection, NumberChangeLabels } from "../number-change";
export { defaultNumberChangeLabels } from "../number-change";

/** A number that briefly highlights when it changes. The ref receives the element */
export const NumberChange = RawNumberChange;
export type NumberChangeProps = React.ComponentProps<typeof NumberChange>;
