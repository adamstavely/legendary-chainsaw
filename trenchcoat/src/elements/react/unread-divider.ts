import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcUnreadDivider, type UnreadDividerJump } from "../unread-divider";
import { h } from "./internal";

export type { UnreadDividerJump, UnreadDividerLabels, UnreadDividerPlace, UnreadDividerVariant } from "../unread-divider";
export { defaultUnreadDividerLabels } from "../unread-divider";

const RawUnreadDivider = createComponent({
  tagName: "tc-unread-divider",
  elementClass: TcUnreadDivider,
  react: React,
  events: {
    onTcSeen: "tc-seen" as EventName<CustomEvent<Record<string, never>>>,
    onTcJump: "tc-jump" as EventName<CustomEvent<UnreadDividerJump>>,
    onTcMarkRead: "tc-mark-read" as EventName<CustomEvent<Record<string, never>>>,
  },
});
type RawUnreadDividerProps = React.ComponentProps<typeof RawUnreadDivider>;
export type UnreadDividerProps = Omit<RawUnreadDividerProps, "onTcSeen" | "onTcJump" | "onTcMarkRead" | "children"> & {
  /** The line was on screen for the first time – a good moment to move the last-read point */
  onSeen?: () => void;
  /** The pill was pressed; call `event.preventDefault()` to scroll your own way */
  onJump?: (place: UnreadDividerJump["place"], event: CustomEvent<UnreadDividerJump>) => void;
  /** Mark as read was pressed; record it, or call `event.preventDefault()` to keep the line */
  onMarkRead?: (event: CustomEvent<Record<string, never>>) => void;
};

/** The "New" line where a conversation's unread messages begin, with a pill back to it while it's out of view */
export function UnreadDivider({ onSeen, onJump, onMarkRead, ...props }: UnreadDividerProps) {
  return h(RawUnreadDivider, {
    ...props,
    onTcSeen: () => onSeen?.(),
    onTcJump: (e: CustomEvent<UnreadDividerJump>) => onJump?.(e.detail.place, e),
    onTcMarkRead: (e: CustomEvent<Record<string, never>>) => onMarkRead?.(e),
  });
}
