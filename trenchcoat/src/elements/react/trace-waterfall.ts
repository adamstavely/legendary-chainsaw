import * as React from "react";
import { type TraceCollapsedChange, type TraceOpenChange, type TraceSort, type TraceSortChange, type TraceSpan as TraceSpanData, type TraceView, type TraceViewChange } from "../trace-waterfall";
import { h, isNode, useStaged } from "./internal";
import { RawTraceWaterfall } from "./raw/trace-waterfall";

export type { TraceMetric, TraceSort, TraceSpanKind, TraceSpanStatus, TraceView, TraceViewChange } from "../trace-waterfall";
/** React nodes in place of elements: a span's icon */
export type TraceSpan = Omit<TraceSpanData, "icon" | "children"> & { icon?: React.ReactNode; children?: TraceSpan[] };

type RawTraceWaterfallProps = React.ComponentProps<typeof RawTraceWaterfall>;
export type TraceWaterfallProps = Omit<RawTraceWaterfallProps, "root" | "heading" | "collapsed" | "openId" | "sort" | "view" | "onTcCollapsedChange" | "onTcOpenChange" | "onTcSortChange" | "onTcViewChange"> & {
  /** The run: its root span, with the others as children */
  root: TraceSpan;
  /** The heading, and the tree's name */
  title?: string;
  /** Controlled ids of folded spans */
  collapsed?: string[];
  /** Ids of the spans folded on mount when `collapsed` isn't controlled */
  defaultCollapsed?: string[];
  /** Called with the ids of every folded span after a fold or an unfold */
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Controlled id of the span whose details are open */
  openId?: string | null;
  /** Id of the span whose details are open on mount when `openId` isn't controlled */
  defaultOpenId?: string | null;
  /** Called when a span's details open (with the span) or close (null) */
  onOpenChange?: (id: string | null, span?: TraceSpan) => void;
  /** Controlled order: "time" (the timeline) or "cost" (the calls by cost) */
  sort?: TraceSort;
  /** The order on mount when `sort` isn't controlled */
  defaultSort?: TraceSort;
  /** Called with the order the person picked */
  onSortChange?: (sort: TraceSort) => void;
  /** Controlled view: "waterfall" or "flame" (the flame graph) */
  view?: TraceView;
  /** The view on mount when `view` isn't controlled */
  defaultView?: TraceView;
  /** Called with the view the person switched to */
  onViewChange?: (view: TraceView) => void;
};

/**
 * Like useControlled, but an uncontrolled value is tracked here as well: the wrapper sets every prop on each render, so
 * passing the starting value again would undo the user's change whenever the parent re-renders
 */
function useValue<T>(value: T | undefined, defaultValue: T, onChange: ((next: T) => void) | undefined) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const handler = (next: T, event: Event) => {
    if (controlled) event.preventDefault();
    else setInner(next);
    onChange?.(next);
  };
  return { value: controlled ? value : inner, handler };
}

const walk = (s: TraceSpan): TraceSpan[] => [s, ...(s.children ?? []).flatMap(walk)];
const NONE: string[] = [];

export function TraceWaterfall({ root, title = "Trace", collapsed, defaultCollapsed = NONE, onCollapsedChange, openId, defaultOpenId = null, onOpenChange, sort, defaultSort = "time", onSortChange, view, defaultView = "waterfall", onViewChange, ...props }: TraceWaterfallProps) {
  const { stage, els } = useStaged(walk(root).filter((s) => isNode(s.icon)).map((s) => [s.id, s.icon]));
  const data = React.useMemo(() => {
    const map = (s: TraceSpan): TraceSpanData => ({ ...s, icon: isNode(s.icon) ? els[s.id] : (s.icon as Element | undefined), children: s.children?.map(map) });
    return map(root);
  }, [root, els]);
  const c = useValue(collapsed, defaultCollapsed, onCollapsedChange);
  const so = useValue<TraceSort>(sort, defaultSort, onSortChange);
  const vw = useValue<TraceView>(view, defaultView, onViewChange);
  const o = useValue<string | null>(openId, defaultOpenId, onOpenChange && ((id) => onOpenChange(id, id ? walk(root).find((s) => s.id === id) : undefined)));
  return h(React.Fragment, null, stage, h(RawTraceWaterfall, {
    ...props,
    root: data,
    heading: title,
    collapsed: c.value,
    openId: o.value,
    sort: so.value,
    view: vw.value,
    onTcSortChange: (e: CustomEvent<TraceSortChange>) => so.handler(e.detail.sort, e),
    onTcViewChange: (e: CustomEvent<TraceViewChange>) => vw.handler(e.detail.view, e),
    onTcCollapsedChange: (e: CustomEvent<TraceCollapsedChange>) => c.handler(e.detail.collapsed, e),
    onTcOpenChange: (e: CustomEvent<TraceOpenChange>) => o.handler(e.detail.openId, e),
  }));
}
