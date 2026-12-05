import * as React from "react";
import { type WorkOpen } from "../work-item";
import { h } from "./internal";
import { RawWorkItem } from "./raw/work-item";

export type { WorkPerson, WorkStatus } from "../work-item";
export { defaultWorkStatusLabels } from "../work-item";

type RawProps = React.ComponentProps<typeof RawWorkItem>;
type Owned = "heading" | "onTcOpen" | "children";
export type WorkItemProps = Omit<RawProps, Owned> & {
  /** The work's title, and the card's control */
  title: string;
  /** The card was opened; return false to stop a link following */
  onOpen?: (href?: string) => boolean | void;
};

export function WorkItem({ title, onOpen, ...props }: WorkItemProps) {
  return h(RawWorkItem, {
    ...props,
    heading: title,
    onTcOpen: (e: CustomEvent<WorkOpen>) => {
      if (onOpen?.(e.detail.href) === false) e.preventDefault();
    },
  });
}
