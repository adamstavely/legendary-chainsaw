import * as React from "react";
import { type StateMachineSelectedChange, type StateMachineState, type StateMachineTransitionEvent } from "../state-machine";
import { h, useControlled } from "./internal";
import { RawStateMachine } from "./raw/state-machine";

export type { StateKind, StateMachineState, StateMachineTransition, StateMachineTransitionEvent } from "../state-machine";

type RawProps = React.ComponentProps<typeof RawStateMachine>;
type Owned = "heading" | "current" | "selected" | "onTcTransition" | "onTcSelectedChange" | "children";
export type StateMachineProps = Omit<RawProps, Owned> & {
  /** The heading, and the drawing's name */
  title?: string;
  /** The state it's in – controlled when given: update it (and `history`) in onTransition */
  current?: string | null;
  /** The state on mount when `current` isn't controlled; by default the initial state */
  defaultCurrent?: string | null;
  /** An event fired from the current state */
  onTransition?: (transition: StateMachineTransitionEvent) => void;
  /** The state whose transitions are open – controlled when given (null for none) */
  selected?: string | null;
  /** The state open on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A state's transitions opened or closed */
  onSelectedChange?: (selected: string | null, state?: StateMachineState) => void;
};

export function StateMachine({ title, current, defaultCurrent = null, onTransition, selected, defaultSelected = null, onSelectedChange, ...props }: StateMachineProps) {
  const fired = React.useRef<StateMachineTransitionEvent | undefined>(undefined);
  const reportFire = React.useCallback(() => {
    if (fired.current) onTransition?.(fired.current);
  }, [onTransition]);
  const c = useControlled<string | null>(current, defaultCurrent, onTransition ? reportFire : undefined);
  const picked = React.useRef<StateMachineState | undefined>(undefined);
  const reportPick = React.useCallback((next: string | null) => onSelectedChange?.(next, picked.current), [onSelectedChange]);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? reportPick : undefined);
  return h(RawStateMachine, {
    ...props,
    heading: title ?? "State machine",
    current: c.value,
    selected: s.value,
    onTcTransition: (e: CustomEvent<StateMachineTransitionEvent>) => {
      fired.current = e.detail;
      c.handler(e.detail.to, e);
    },
    onTcSelectedChange: (e: CustomEvent<StateMachineSelectedChange>) => {
      picked.current = e.detail.state;
      s.handler(e.detail.selected, e);
    },
  });
}
