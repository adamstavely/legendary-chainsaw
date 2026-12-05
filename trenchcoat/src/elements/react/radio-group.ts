import * as React from "react";
import { h, useControlled } from "./internal";
import { RawRadioGroup as Raw } from "./raw/radio-group";
export type { SettingsRadioOption } from "../radio-group";
export type RadioGroupProps = Omit<
  React.ComponentProps<typeof Raw>,
  "value" | "defaultValue" | "onChange" | "onTcValueChange"
> & {
  /** Current value when controlled by the application. */
  value?: string;
  /** Initial value when the element owns its state. */
  defaultValue?: string;
  /** Called with proposed edits; controlled values remain application-owned. */
  onChange?: (value: string) => void;
};
const DEFAULT: string = "";
export function RadioGroup({
  value,
  defaultValue = DEFAULT,
  onChange,
  ...props
}: RadioGroupProps) {
  const state = useControlled(value, defaultValue, onChange);
  return h(Raw, {
    ...props,
    value: state.value,
    onTcValueChange: (e: CustomEvent<{ value: string }>) =>
      state.handler(e.detail.value, e),
  });
}
