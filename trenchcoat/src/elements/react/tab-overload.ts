import * as React from "react";
import { RawTabOverload } from "./raw/tab-overload";

export type TabOverloadProps = Omit<React.ComponentProps<typeof RawTabOverload>, "children" | "look">;
/** Three overlapping browser windows; `label` describes the scene, without it it's decorative */
export function TabOverload(props: TabOverloadProps) {
  return React.createElement(RawTabOverload, props);
}
