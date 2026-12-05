import * as React from "react";
import { RawStaggeredReveal } from "./raw/staggered-reveal";


/** Children arrive one after another, once. The ref receives the element */
export const StaggeredReveal = RawStaggeredReveal;
export type StaggeredRevealProps = React.ComponentProps<typeof StaggeredReveal>;
