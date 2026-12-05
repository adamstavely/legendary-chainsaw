import * as React from "react";
import { type AlertRun, type AlertsChange, type SearchAlert } from "../saved-search-alerts";
import { h, useControlled } from "./internal";
import { RawSavedSearchAlerts } from "./raw/saved-search-alerts";

export type { AlertChange, AlertChannel, AlertFrequency, SearchAlert } from "../saved-search-alerts";

type RawProps = React.ComponentProps<typeof RawSavedSearchAlerts>;
type Owned = "heading" | "alerts" | "onTcAlertsChange" | "onTcRun" | "onTcOpen" | "children";
export type SavedSearchAlertsProps = Omit<RawProps, Owned> & {
  /** The heading, and the list's name */
  title?: string;
  /** The alerts – controlled when given: every change reports the next list through onAlertsChange */
  alerts?: SearchAlert[];
  /** The alerts on mount when `alerts` isn't controlled */
  defaultAlerts?: SearchAlert[];
  /** An alert was added, changed, paused, removed or restored; `next` is the list as it will be */
  onAlertsChange?: (next: SearchAlert[], change: AlertsChange["change"]) => void;
  /** Run now was pressed */
  onRunAlert?: (alert: SearchAlert) => void;
  /** The new matches were asked for */
  onOpenMatches?: (alert: SearchAlert) => void;
};

const NONE: SearchAlert[] = [];

export function SavedSearchAlerts({ title, alerts, defaultAlerts = NONE, onAlertsChange, onRunAlert, onOpenMatches, ...props }: SavedSearchAlertsProps) {
  const list = useControlled<SearchAlert[]>(alerts, defaultAlerts, undefined);
  return h(RawSavedSearchAlerts, {
    ...props,
    heading: title ?? "Search alerts",
    alerts: list.value,
    onTcAlertsChange: (e: CustomEvent<AlertsChange>) => {
      onAlertsChange?.(e.detail.alerts, e.detail.change);
      list.handler(e.detail.alerts, e);
    },
    onTcRun: (e: CustomEvent<AlertRun>) => onRunAlert?.(e.detail.alert),
    onTcOpen: (e: CustomEvent<AlertRun>) => onOpenMatches?.(e.detail.alert),
  });
}
