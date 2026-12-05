import * as React from "react";
import {
  type SearchHistoryEntry,
  type SearchHistoryRemove,
  type SearchHistorySavedChange,
  type SearchHistorySchedule,
  type SearchHistorySelect,
  type SearchHistoryTab,
  type SearchHistoryTabChange,
} from "../search-history";
import { h, useControlled } from "./internal";
import { RawSearchHistory } from "./raw/search-history";

export type { SearchHistoryEntry, SearchHistorySchedule, SearchHistoryTab } from "../search-history";

type RawProps = React.ComponentProps<typeof RawSearchHistory>;
type Owned = "heading" | "searches" | "tab" | "onTcSelect" | "onTcSavedChange" | "onTcRemove" | "onTcRestore" | "onTcTabChange" | "onTcSchedule" | "children";
export type SearchHistoryProps = Omit<RawProps, Owned> & {
  /** The heading, and the list's name */
  title?: string;
  /** The searches – controlled when given: saving, removing and Undo report the next list through onSearchesChange */
  searches?: SearchHistoryEntry[];
  /** The searches on mount when `searches` isn't controlled */
  defaultSearches?: SearchHistoryEntry[];
  /** A search was saved, unsaved, removed or put back; `next` is the list as it will be */
  onSearchesChange?: (next: SearchHistoryEntry[]) => void;
  /** The tab shown – controlled when given */
  tab?: SearchHistoryTab;
  /** The tab on mount when `tab` isn't controlled */
  defaultTab?: SearchHistoryTab;
  /** The tab changed */
  onTabChange?: (tab: SearchHistoryTab) => void;
  /** A search was picked to run again */
  onRunAgain?: (search: SearchHistoryEntry) => void;
  /** Schedule was pressed on a saved search (with `schedulable`) – open your routine form */
  onSchedule?: (search: SearchHistoryEntry) => void;
};

const NONE: SearchHistoryEntry[] = [];

export function SearchHistory({ title, searches, defaultSearches = NONE, onSearchesChange, tab, defaultTab = "recent", onTabChange, onRunAgain, onSchedule, ...props }: SearchHistoryProps) {
  const list = useControlled<SearchHistoryEntry[]>(searches, defaultSearches, onSearchesChange);
  const t = useControlled<SearchHistoryTab>(tab, defaultTab, onTabChange);
  return h(RawSearchHistory, {
    ...props,
    heading: title ?? "Search history",
    searches: list.value,
    tab: t.value,
    onTcSavedChange: (e: CustomEvent<SearchHistorySavedChange>) => list.handler(e.detail.searches, e),
    onTcRemove: (e: CustomEvent<SearchHistoryRemove>) => list.handler(e.detail.searches, e),
    onTcRestore: (e: CustomEvent<SearchHistoryRemove>) => list.handler(e.detail.searches, e),
    onTcTabChange: (e: CustomEvent<SearchHistoryTabChange>) => t.handler(e.detail.tab, e),
    onTcSelect: (e: CustomEvent<SearchHistorySelect>) => onRunAgain?.(e.detail.search),
    onTcSchedule: (e: CustomEvent<SearchHistorySchedule>) => onSchedule?.(e.detail.search),
  });
}
