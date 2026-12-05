import * as React from "react";
import { RawStackSpread } from "./raw/stack-spread";

/** An overlapping stack that fans apart on hover or focus, with "+N" past `max`. The items are the children. The ref receives the element */
export const StackSpread = RawStackSpread;
export type StackSpreadProps = React.ComponentProps<typeof StackSpread>;
