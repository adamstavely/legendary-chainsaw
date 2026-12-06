import * as React from "react";
import type { ChatThreadLoadEarlier } from "../chat-thread";
import { h } from "./internal";
import { RawChatThread } from "./raw/chat-thread";

export type { ChatThreadLabels, ChatThreadLoadEarlier, ChatThreadMessage } from "../chat-thread";
export { defaultChatThreadLabels } from "../chat-thread";

type RawChatThreadProps = React.ComponentProps<typeof RawChatThread>;
export type ChatThreadProps = Omit<RawChatThreadProps, "onTcLoadEarlier"> & {
  /**
   * Load earlier messages was pressed, with the id of the earliest message shown. Return a promise and the thread
   * shows Loading… until it settles – and "Couldn't load earlier messages" with Try again if it rejects. Return nothing
   * and it shows Loading… until earlier messages arrive (or you set `loadingEarlier`).
   */
  onLoadEarlier?: (before: string | undefined, event: CustomEvent<ChatThreadLoadEarlier>) => void | Promise<unknown>;
};

/** A scrolling chat conversation that stays at the latest message while the reader is there */
export function ChatThread({ onLoadEarlier, loadingEarlier, earlierFailed, ...props }: ChatThreadProps) {
  const [pending, setPending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const alive = React.useRef(true);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const onTcLoadEarlier = (e: CustomEvent<ChatThreadLoadEarlier>) => {
    const out = onLoadEarlier?.(e.detail.before, e);
    if (!out || typeof (out as Promise<unknown>).then !== "function") return;
    // The promise is the pending state: the element doesn't set its own
    e.preventDefault();
    setPending(true);
    setFailed(false);
    (out as Promise<unknown>).then(
      () => alive.current && setPending(false),
      () => {
        if (!alive.current) return;
        setPending(false);
        setFailed(true);
      },
    );
  };
  return h(RawChatThread, { ...props, loadingEarlier: loadingEarlier ?? pending, earlierFailed: earlierFailed ?? failed, onTcLoadEarlier });
}
