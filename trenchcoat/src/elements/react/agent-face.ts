import * as React from "react";
import { h } from "./internal";
import { RawAgentFace } from "./raw/agent-face";

export type { AgentFaceGesture, AgentFaceMotion, AgentFaceState } from "../agent-face";

export type AgentFaceProps = React.ComponentProps<typeof RawAgentFace>;

/** Agent Face – Donovan's animated face, which shows what the agent is doing. Its ref has `playGesture` */
export function AgentFace(props: AgentFaceProps) {
  return h(RawAgentFace, props);
}
