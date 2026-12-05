import * as React from "react";
import { RawAttentionPulse } from "./raw/attention-pulse";

/** Draws the eye once with a soft ring. The ref receives the element */
export const AttentionPulse = RawAttentionPulse;
export type AttentionPulseProps = React.ComponentProps<typeof AttentionPulse>;
