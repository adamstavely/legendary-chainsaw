import * as React from "react";
import { RawAgentScene } from "./raw/agent-scene";

export type { AgentScene as AgentSceneName } from "../agent-scene";

/** The assistant in a small scene; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const AgentScene = RawAgentScene;
export type AgentSceneProps = React.ComponentProps<typeof AgentScene>;
