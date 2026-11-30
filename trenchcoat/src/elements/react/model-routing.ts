import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcModelRouting, type ModelRoutingChange, type ModelRoutingValue, type RouteTestRequest, type RouteTrafficView, type RouteViewChange } from "../model-routing";
import { h, useControlled } from "./internal";

export type { ModelRoutingValue, RouteBreakerState, RouteEscalation, RouteHealthStatus, RouteRule, RouteTarget, RouteTargetHealth, RouteTargetKind, RouteTestResult, RouteTraffic, RouteTrafficView } from "../model-routing";

const RawModelRouting = createComponent({
  tagName: "tc-model-routing",
  elementClass: TcModelRouting,
  react: React,
  events: {
    onTcValueChange: "tc-value-change" as EventName<CustomEvent<ModelRoutingChange>>,
    onTcRouteTest: "tc-route-test" as EventName<CustomEvent<RouteTestRequest>>,
    onTcViewChange: "tc-view-change" as EventName<CustomEvent<RouteViewChange>>,
  },
});

type RawProps = React.ComponentProps<typeof RawModelRouting>;
export type ModelRoutingProps = Omit<RawProps, "value" | "defaultValue" | "heading" | "view" | "onTcValueChange" | "onTcRouteTest" | "onTcViewChange" | "onChange"> & {
  /** Shown at the top; names the group */
  title?: string;
  /** The rules and the fallback chain (controlled) */
  value?: ModelRoutingValue;
  /** The rules and the chain to start with when uncontrolled */
  defaultValue?: ModelRoutingValue;
  /** Called with the whole routing after a reorder, removal or added fallback */
  onChange?: (value: ModelRoutingValue) => void;
  /** Test a route was submitted: work out where `input` goes and pass the answer back as `testResult` */
  onTest?: (input: string, value: ModelRoutingValue) => void;
  /** How the Traffic section splits the targets (controlled) */
  view?: RouteTrafficView;
  /** The Traffic section's view to start with when uncontrolled */
  defaultView?: RouteTrafficView;
  /** Called with the view the person picked */
  onViewChange?: (view: RouteTrafficView) => void;
};

const EMPTY: ModelRoutingValue = { rules: [], fallbacks: [] };

export function ModelRouting({ title, value, defaultValue = EMPTY, onChange, onTest, view, defaultView = "volume", onViewChange, ...props }: ModelRoutingProps) {
  const v = useControlled(value, defaultValue, onChange);
  const w = useControlled(view, defaultView, onViewChange);
  return h(RawModelRouting, {
    ...props,
    ...(title !== undefined ? { heading: title } : {}),
    value: v.value,
    view: w.value,
    onTcValueChange: (e: CustomEvent<ModelRoutingChange>) => v.handler(e.detail.value, e),
    onTcViewChange: (e: CustomEvent<RouteViewChange>) => w.handler(e.detail.view, e),
    onTcRouteTest: (e: CustomEvent<RouteTestRequest>) => {
      // Nobody to answer: don't show the test as pending
      if (!onTest) e.preventDefault();
      else onTest(e.detail.input, e.detail.value);
    },
  });
}
