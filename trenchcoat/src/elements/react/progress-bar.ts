import * as React from "react";
import { RawProgressBar } from "./raw/progress-bar";


/** A thin bar for a wait, of known or unknown length. The ref receives the element */
export const ProgressBar = RawProgressBar;
export type ProgressBarProps = React.ComponentProps<typeof ProgressBar>;
