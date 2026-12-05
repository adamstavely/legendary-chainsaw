import * as React from "react";
import { RawCollapse } from "./raw/collapse";

/** Content that glides open and shut to its real height. The ref receives the element */
export const Collapse = RawCollapse;
export type CollapseProps = React.ComponentProps<typeof Collapse>;
