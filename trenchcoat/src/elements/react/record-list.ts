import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import {
  TcRecordList,
  type RecordActionEvent,
  type RecordCopy,
  type RecordFilterChange,
  type RecordItem,
  type RecordOpen,
  type RecordRevealedChange,
  type RecordSelectedChange,
} from "../record-list";
import { h, useControlled } from "./internal";

export type {
  RecordAction,
  RecordActionEvent,
  RecordCopy,
  RecordFilterChange,
  RecordGroup,
  RecordIcon,
  RecordItem,
  RecordMask,
  RecordOpen,
  RecordRevealedChange,
  RecordSelectedChange,
  RecordSort,
  RecordStat,
  RecordStatus,
  RecordTone,
} from "../record-list";
export { defaultRecordStatuses, hiddenWords, maskValue } from "../record-list";

const RawRecordList = createComponent({
  tagName: "tc-record-list",
  elementClass: TcRecordList,
  react: React,
  events: {
    onTcOpen: "tc-open" as EventName<CustomEvent<RecordOpen>>,
    onTcRevealedChange: "tc-revealed-change" as EventName<CustomEvent<RecordRevealedChange>>,
    onTcSelectedChange: "tc-selected-change" as EventName<CustomEvent<RecordSelectedChange>>,
    onTcFilterChange: "tc-filter-change" as EventName<CustomEvent<RecordFilterChange>>,
    onTcCopy: "tc-copy" as EventName<CustomEvent<RecordCopy>>,
    onTcAction: "tc-action" as EventName<CustomEvent<RecordActionEvent>>,
  },
});
type RawProps = React.ComponentProps<typeof RawRecordList>;
type Owned =
  | "heading"
  | "revealed"
  | "selected"
  | "filter"
  | "onTcOpen"
  | "onTcRevealedChange"
  | "onTcSelectedChange"
  | "onTcFilterChange"
  | "onTcCopy"
  | "onTcAction"
  | "onCopy"
  | "children";
export type RecordListProps = Omit<RawProps, Owned> & {
  /** The heading, and the list's name */
  title?: string;
  /** The ids whose values are shown – controlled when given */
  revealed?: string[];
  /** The ids shown on mount when `revealed` isn't controlled */
  defaultRevealed?: string[];
  /** A value was shown or masked again; `revealed` is the new list */
  onRevealedChange?: (revealed: string[]) => void;
  /** The picked row, when `selectable` – controlled when given (null for none) */
  selected?: string | null;
  /** The row picked on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A row was picked or cleared; `record` is the picked one */
  onSelectedChange?: (selected: string | null, record?: RecordItem) => void;
  /** The status shown, or "all" – controlled when given */
  filter?: string;
  /** The status shown on mount when `filter` isn't controlled */
  defaultFilter?: string;
  /** A status filter was chosen */
  onFilterChange?: (filter: string) => void;
  /** Open was pressed on a row */
  onOpen?: (record: RecordItem) => void;
  /** Copy was pressed; return false to stop the copy */
  onCopyValue?: (record: RecordItem, text: string) => boolean | void;
  /** One of the page's row actions was pressed */
  onAction?: (action: string, record: RecordItem) => void;
  /** View all was pressed */
  onViewAll?: () => void;
};

const NONE: string[] = [];

export function RecordList({
  title,
  revealed,
  defaultRevealed = NONE,
  onRevealedChange,
  selected,
  defaultSelected = null,
  onSelectedChange,
  filter,
  defaultFilter = "all",
  onFilterChange,
  onOpen,
  onCopyValue,
  onAction,
  onViewAll,
  ...props
}: RecordListProps) {
  const r = useControlled<string[]>(revealed, defaultRevealed, onRevealedChange);
  const picked = React.useRef<RecordItem | undefined>(undefined);
  const report = React.useCallback((next: string | null) => onSelectedChange?.(next, picked.current), [onSelectedChange]);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? report : undefined);
  const f = useControlled<string>(filter, defaultFilter, onFilterChange);
  return h(RawRecordList, {
    ...props,
    heading: title ?? "Records",
    revealed: r.value,
    selected: s.value,
    filter: f.value,
    onTcRevealedChange: (e: CustomEvent<RecordRevealedChange>) => r.handler(e.detail.revealed, e),
    onTcSelectedChange: (e: CustomEvent<RecordSelectedChange>) => {
      picked.current = e.detail.record;
      s.handler(e.detail.selected, e);
    },
    onTcFilterChange: (e: CustomEvent<RecordFilterChange>) => f.handler(e.detail.filter, e),
    onTcOpen: (e: CustomEvent<RecordOpen>) => onOpen?.(e.detail.record),
    onTcCopy: (e: CustomEvent<RecordCopy>) => {
      if (onCopyValue?.(e.detail.record, e.detail.text) === false) e.preventDefault();
    },
    onTcAction: (e: CustomEvent<RecordActionEvent>) => {
      if (e.detail.action === "view-all" && !e.detail.record) onViewAll?.();
      else if (e.detail.record) onAction?.(e.detail.action, e.detail.record);
    },
  });
}
