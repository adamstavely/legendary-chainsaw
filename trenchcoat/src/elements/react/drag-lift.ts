import * as React from "react";
import { RawDragLift } from "./raw/drag-lift";

export type { DragLiftMove } from "../drag-lift";

/** Lifts its child while it's dragged. The ref receives the element */
export const DragLift = RawDragLift;
export type DragLiftProps = React.ComponentProps<typeof DragLift>;
