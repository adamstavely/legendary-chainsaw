import * as React from "react";
import type { ChatMessageRetry } from "../chat-message";
import { h } from "./internal";
import { RawChatMessage } from "./raw/chat-message";

export type { ChatAttachment, ChatMessageLabels, ChatMessageRetry, ChatMessageStatus, ChatSender } from "../chat-message";
export { defaultChatMessageLabels } from "../chat-message";

type RawChatMessageProps = React.ComponentProps<typeof RawChatMessage>;
export type ChatBubbleProps = Omit<RawChatMessageProps, "onTcRetry"> & {
  /** Retry was pressed on a failed message; call `event.preventDefault()` to keep it "Not sent" */
  onRetry?: (messageId: string, event: CustomEvent<ChatMessageRetry>) => void;
};

/**
 * One chat message (`<tc-chat-message>`): author, time, the text or children, file chips, a sending status with Retry,
 * and `slot="actions"` children under it. Named ChatBubble in React, since `ChatMessage` is Writing Assistant's
 * message type.
 */
export function ChatBubble({ onRetry, ...props }: ChatBubbleProps) {
  return h(RawChatMessage, { ...props, onTcRetry: (e: CustomEvent<ChatMessageRetry>) => onRetry?.(e.detail.messageId, e) });
}
