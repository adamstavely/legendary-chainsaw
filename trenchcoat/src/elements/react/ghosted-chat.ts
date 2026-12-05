import * as React from "react";
import { RawGhostedChat } from "./raw/ghosted-chat";

/** Unanswered chat messages; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const GhostedChat = RawGhostedChat;
export type GhostedChatProps = React.ComponentProps<typeof GhostedChat>;
