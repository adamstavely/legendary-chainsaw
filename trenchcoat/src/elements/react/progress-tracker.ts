import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import {
  TcProgressTracker,
  type ProgressDoneChange,
  type ProgressGroup as ProgressGroupData,
  type ProgressMinimizedChange,
  type ProgressOpenGroupsChange,
  type ProgressStep as ProgressStepData,
  type ProgressStepAction,
} from "../progress-tracker";
import { h, isNode, useControlled, useStaged } from "./internal";

/** A step: the icon and the description may be React nodes */
export type ProgressStep = Omit<ProgressStepData, "icon" | "description"> & {
  /** Small icon on the right, e.g. the app the step belongs to */
  icon?: React.ReactNode;
  /** A line under the label – may hold a <Kbd> */
  description?: React.ReactNode;
};
/** A collapsible section of steps with its own count */
export type ProgressGroup = Omit<ProgressGroupData, "steps"> & { steps: ProgressStep[] };

const RawProgressTracker = createComponent({
  tagName: "tc-progress-tracker",
  elementClass: TcProgressTracker,
  react: React,
  events: {
    onTcDoneChange: "tc-done-change" as EventName<CustomEvent<ProgressDoneChange>>,
    onTcStepAction: "tc-step-action" as EventName<CustomEvent<ProgressStepAction>>,
    onTcOpenGroupsChange: "tc-open-groups-change" as EventName<CustomEvent<ProgressOpenGroupsChange>>,
    onTcMinimizedChange: "tc-minimized-change" as EventName<CustomEvent<ProgressMinimizedChange>>,
    onTcClose: "tc-close" as EventName<CustomEvent<null>>,
  },
});
type RawProgressTrackerProps = React.ComponentProps<typeof RawProgressTracker>;
export type ProgressTrackerProps = Omit<
  RawProgressTrackerProps,
  | "heading"
  | "steps"
  | "groups"
  | "done"
  | "defaultDone"
  | "openGroups"
  | "minimized"
  | "onChange"
  | "onTcDoneChange"
  | "onTcStepAction"
  | "onTcOpenGroupsChange"
  | "onTcMinimizedChange"
  | "onTcClose"
> & {
  /** The heading, and the progress bar's name */
  title?: string;
  /** The checklist. Each step's `done` flag is where it starts; when the flags change, the tracker follows them */
  steps?: ProgressStep[];
  /** Collapsible sections of steps, each with its own count – in place of `steps` */
  groups?: ProgressGroup[];
  /** Ids of the ticked steps. Controlled when defined – pair it with `onDoneChange` */
  done?: string[];
  /** Ids ticked on mount when `done` isn't controlled – defaults to the steps marked `done` */
  defaultDone?: string[];
  /** Called with the ticked ids whenever a step is ticked or cleared */
  onDoneChange?: (done: string[]) => void;
  /** Called with every step and its new `done` flag whenever a step is ticked or cleared */
  onChange?: (steps: ProgressStep[]) => void;
  /** Called when a step's action button is pressed; return false to leave the step open */
  onStepAction?: (id: string, step: ProgressStep) => boolean | void;
  /** Ids of the unfolded groups. Controlled when defined – pair it with `onOpenGroupsChange` */
  openGroups?: string[];
  /** Called with the unfolded group ids whenever a group folds or unfolds */
  onOpenGroupsChange?: (openGroups: string[]) => void;
  /** The body is folded under the header. Controlled when defined – pair it with `onMinimizedChange` */
  minimized?: boolean;
  /** Folded on mount when `minimized` isn't controlled */
  defaultMinimized?: boolean;
  /** Called when Minimize or Expand is pressed */
  onMinimizedChange?: (minimized: boolean) => void;
  /** Called when Close is pressed (shown with `closable`) */
  onClose?: () => void;
};

export function ProgressTracker({
  title = "Getting started",
  steps = [],
  groups,
  done,
  defaultDone,
  onDoneChange,
  onChange,
  onStepAction,
  openGroups,
  onOpenGroupsChange,
  minimized,
  defaultMinimized = false,
  onMinimizedChange,
  onClose,
  ...props
}: ProgressTrackerProps) {
  const all = React.useMemo(() => (groups ? groups.flatMap((g) => g.steps) : steps), [groups, steps]);
  const { stage, els } = useStaged([
    ...all.filter((s) => isNode(s.icon)).map((s): [string, React.ReactNode] => [`i:${s.id}`, s.icon]),
    ...all.filter((s) => isNode(s.description)).map((s): [string, React.ReactNode] => [`d:${s.id}`, h("span", null, s.description)]),
  ]);
  const toData = React.useCallback(
    (list: ProgressStep[]) =>
      list.map((s) => ({
        ...s,
        icon: isNode(s.icon) ? els[`i:${s.id}`] : s.icon,
        description: isNode(s.description) ? (els[`d:${s.id}`] ?? "") : s.description,
      })) as ProgressStepData[],
    [els],
  );
  const data = React.useMemo(() => (groups ? undefined : toData(steps)), [groups, steps, toData]);
  const groupData = React.useMemo(() => groups?.map((g) => ({ ...g, steps: toData(g.steps) })), [groups, toData]);
  const [initial] = React.useState(defaultDone);
  const min = useControlled(minimized, defaultMinimized, onMinimizedChange);
  return h(React.Fragment, null, stage, h(RawProgressTracker, {
    ...props,
    heading: title,
    steps: data ?? [],
    groups: groupData,
    done,
    defaultDone: initial,
    openGroups,
    minimized: min.value,
    onTcDoneChange: (e: CustomEvent<ProgressDoneChange>) => {
      if (done !== undefined) e.preventDefault();
      const next = new Set(e.detail.done);
      onDoneChange?.(e.detail.done);
      onChange?.(all.map((s) => ({ ...s, done: next.has(s.id) })));
    },
    onTcStepAction: (e: CustomEvent<ProgressStepAction>) => {
      const step = all.find((s) => s.id === e.detail.id);
      if (step && onStepAction?.(step.id, step) === false) e.preventDefault();
    },
    onTcOpenGroupsChange: (e: CustomEvent<ProgressOpenGroupsChange>) => {
      if (openGroups !== undefined) e.preventDefault();
      onOpenGroupsChange?.(e.detail.openGroups);
    },
    onTcMinimizedChange: (e: CustomEvent<ProgressMinimizedChange>) => min.handler(e.detail.minimized, e),
    onTcClose: () => onClose?.(),
  }));
}

/** Keyboard key for step descriptions, e.g. <Kbd>⌘K</Kbd> */
export const Kbd = ({ children }: { children: React.ReactNode }) => h("kbd", { className: "ui-progress__kbd" }, children);
