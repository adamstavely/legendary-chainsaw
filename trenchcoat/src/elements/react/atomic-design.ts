import * as React from "react";
import { RawAtomicDesign } from "./raw/atomic-design";

export type { AtomicDesignLabels, AtomicDesignStage } from "../atomic-design";
export { defaultAtomicDesignLabels } from "../atomic-design";

/** Atomic Design illustration, one stage at a time: overview, atoms, molecule, organism, template or page */
export const AtomicDesign = RawAtomicDesign;
export type AtomicDesignProps = React.ComponentProps<typeof AtomicDesign>;
