import * as React from "react";
import { RawScanStatus } from "./raw/scan-status";

export type { ScanAction, ScanActionDetail, ScanLayout, ScanState, ScanStatusLabels } from "../scan-status";
export { defaultScanStatusLabels } from "../scan-status";

/** Where a file stands in malware scanning. The ref receives the element */
export const ScanStatus = RawScanStatus;
export type ScanStatusProps = React.ComponentProps<typeof ScanStatus>;
