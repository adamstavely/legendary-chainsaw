import * as React from "react";
import { type Notice } from "../notification-stack";
import { h } from "./internal";
import { RawNotificationStack } from "./raw/notification-stack";

export type { Notice, NoticePattern } from "../notification-stack";

type RawNotificationStackProps = React.ComponentProps<typeof RawNotificationStack>;
export type NotificationStackProps = Omit<RawNotificationStackProps, "onTcDismiss" | "notices"> & {
  /** The notices to show, front first */
  notices: Notice[];
  /** Called after a notice was dismissed */
  onDismiss?: (notice: Notice) => void;
};
export function NotificationStack({ onDismiss, ...props }: NotificationStackProps) {
  return h(RawNotificationStack, { ...props, onTcDismiss: (e: CustomEvent<Notice>) => onDismiss?.(e.detail) });
}
