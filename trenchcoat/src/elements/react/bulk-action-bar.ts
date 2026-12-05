import * as React from "react";
import { RawBulkActionBar } from "./raw/bulk-action-bar";

export type { BulkAction, BulkActionBarLabels, BulkActionDetail, BulkUndoDetail } from "../bulk-action-bar";
export { defaultBulkActionBarLabels } from "../bulk-action-bar";

/** What can be done to everything selected. The ref receives the element */
export const BulkActionBar = RawBulkActionBar;
export type BulkActionBarProps = React.ComponentProps<typeof BulkActionBar>;
