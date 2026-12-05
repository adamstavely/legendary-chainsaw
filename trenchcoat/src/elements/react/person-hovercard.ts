import * as React from "react";
import { type HovercardActionDetail, type HovercardLookupDetail, type HovercardOpenChange, type HovercardOpenDetail, type HovercardPerson } from "../person-hovercard";
import { h } from "./internal";
import { RawPersonHovercard } from "./raw/person-hovercard";

export type { HovercardAction, HovercardPerson, HovercardResolver, HovercardStatus } from "../person-hovercard";

type RawProps = React.ComponentProps<typeof RawPersonHovercard>;
type Owned = "onTcPersonLookup" | "onTcAction" | "onTcOpen" | "onTcOpenChange";
export type PersonHovercardProps = Omit<RawProps, Owned> & {
  /** The card needs a person's details; answer with `detail.respondWith(person)` */
  onPersonLookup?: (detail: HovercardLookupDetail, event: CustomEvent<HovercardLookupDetail>) => void;
  /** Message was pressed */
  onMessage?: (person: HovercardPerson) => void;
  /** View profile was pressed */
  onViewProfile?: (person: HovercardPerson) => void;
  /** The card opened or closed */
  onCardOpenChange?: (open: boolean) => void;
};

export function PersonHovercard({ onPersonLookup, onMessage, onViewProfile, onCardOpenChange, ...props }: PersonHovercardProps) {
  return h(RawPersonHovercard, {
    ...props,
    onTcPersonLookup: (e: CustomEvent<HovercardLookupDetail>) => onPersonLookup?.(e.detail, e),
    onTcAction: (e: CustomEvent<HovercardActionDetail>) => onMessage?.(e.detail.person),
    onTcOpen: (e: CustomEvent<HovercardOpenDetail>) => onViewProfile?.(e.detail.person),
    onTcOpenChange: (e: CustomEvent<HovercardOpenChange>) => onCardOpenChange?.(e.detail.open),
  });
}
