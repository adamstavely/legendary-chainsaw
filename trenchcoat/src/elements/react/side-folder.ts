import * as React from "react";
import { RawSideFolder } from "./raw/side-folder";

/** A glassy folder on its side; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const SideFolder = RawSideFolder;
export type SideFolderProps = React.ComponentProps<typeof SideFolder>;
