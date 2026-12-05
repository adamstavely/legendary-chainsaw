import * as React from "react";
import { RawListMotion } from "./raw/list-motion";

/** Rows that glide when reordered, added or removed. The ref receives the element */
export const ListMotion = RawListMotion;
export type ListMotionProps = React.ComponentProps<typeof ListMotion>;
