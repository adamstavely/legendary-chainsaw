import * as React from "react";
import { RawBadgePop } from "./raw/badge-pop";

export type { BadgePopPosition } from "../badge-pop";

/** A count badge that pops when the count rises and rolls its digits. The ref receives the element */
export const BadgePop = RawBadgePop;
export type BadgePopProps = React.ComponentProps<typeof BadgePop>;
