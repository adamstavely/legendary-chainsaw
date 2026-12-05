import * as React from "react";
import { RawStatusMorph } from "./raw/status-morph";

export type { StatusMorphLabels, StatusMorphStatus } from "../status-morph";
export { defaultStatusMorphLabels } from "../status-morph";

/** One state's mark changing into the next, with its word. The ref receives the element */
export const StatusMorph = RawStatusMorph;
export type StatusMorphProps = React.ComponentProps<typeof StatusMorph>;
