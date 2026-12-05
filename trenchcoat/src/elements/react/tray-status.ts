import * as React from "react";
import { RawTrayStatus } from "./raw/tray-status";

export type { TrayStatusKind } from "../tray-status";
export { trayStatusWords } from "../tray-status";

/** Tray Status illustration – all done or upload failed – with its words as real text. The ref receives the element */
export const TrayStatus = RawTrayStatus;
export type TrayStatusProps = React.ComponentProps<typeof TrayStatus>;
