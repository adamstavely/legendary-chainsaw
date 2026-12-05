import * as React from "react";
import { RawGlassFolder } from "./raw/glass-folder";

/**
 * A glassy folder; `label` makes it an image, otherwise it is decorative. `open` holds the hover look (pocket tipped
 * forward, documents shifted) without a pointer. The ref receives the element
 */
export const GlassFolder = RawGlassFolder;
export type GlassFolderProps = React.ComponentProps<typeof GlassFolder>;
