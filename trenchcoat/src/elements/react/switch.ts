import * as React from "react";
export type { SwitchPlacement } from "../switch";
import { h, useControlled } from "./internal";
import { RawSwitch as Raw } from "./raw/switch";

export type SwitchProps = Omit<
  React.ComponentProps<typeof Raw>,
  "value" | "defaultValue" | "onChange" | "onTcValueChange"
> & {
  /** Current value when controlled by the application. */
  value?: boolean;
  /** Initial value when the element owns its state. */
  defaultValue?: boolean;
  /** Called with proposed edits; controlled values remain application-owned. */
  onChange?: (value: boolean) => void;
};
const DEFAULT: boolean = false;
export function Switch({
  value,
  defaultValue = DEFAULT,
  onChange,
  ...props
}: SwitchProps) {
  const state = useControlled(value, defaultValue, onChange);
  return h(Raw, {
    ...props,
    value: state.value,
    onTcValueChange: (e: CustomEvent<{ value: boolean }>) =>
      state.handler(e.detail.value, e),
  });
}
