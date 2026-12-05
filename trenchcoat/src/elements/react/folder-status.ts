import * as React from "react";
import { RawFolderStatus } from "./raw/folder-status";

export type { FolderStatusKind } from "../folder-status";
export { folderStatusWords } from "../folder-status";

/** Folder Status illustration – empty, shared, archived or locked – with its words as real text. The ref receives the element */
export const FolderStatus = RawFolderStatus;
export type FolderStatusProps = React.ComponentProps<typeof FolderStatus>;
