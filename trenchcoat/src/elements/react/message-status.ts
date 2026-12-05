import * as React from "react";
import { type MessageStatusCopy } from "../message-status";
import { h } from "./internal";
import { RawMessageStatus } from "./raw/message-status";

export type { MessageReceipt, MessageStatusAction, MessageStatusCopy, MessageStatusLabels, MessageStatusRetry } from "../message-status";
export { defaultMessageStatusLabels, relativeMessageTime } from "../message-status";

type RawMessageStatusProps = React.ComponentProps<typeof RawMessageStatus>;
export type MessageStatusProps = Omit<RawMessageStatusProps, "onTcCopy" | "onTcBranch" | "onTcEdit" | "children"> & {
  /** Called once `text` is on the clipboard (or right away when there's no `text`) */
  onCopyText?: (text?: string) => void;
  /** Called when Branch into a new chat is pressed */
  onBranch?: () => void;
  /** Called when Edit is pressed */
  onEdit?: () => void;
};

/** The row under a sent message: read receipt, relative time, and Copy, Send again, Branch and Edit */
export function MessageStatus({ onCopyText, onBranch, onEdit, ...props }: MessageStatusProps) {
  return h(RawMessageStatus, {
    ...props,
    onTcCopy: (e: CustomEvent<MessageStatusCopy>) => onCopyText?.(e.detail.text),
    onTcBranch: () => onBranch?.(),
    onTcEdit: () => onEdit?.(),
  });
}
