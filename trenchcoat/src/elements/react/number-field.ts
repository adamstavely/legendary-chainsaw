import * as React from "react";
import { h, useControlled } from "./internal";
import { RawNumberField as Raw } from "./raw/number-field";

export type NumberFieldProps = Omit<
  React.ComponentProps<typeof Raw>,
  "value" | "defaultValue" | "onChange" | "onTcValueChange"
> & {
  /** Current value when controlled by the application. */
  value?: number | null;
  /** Initial value when the element owns its state. */
  defaultValue?: number | null;
  /** Called with proposed edits; controlled values remain application-owned. */
  onChange?: (value: number | null) => void;
};
const DEFAULT: number | null = 0;
export function NumberField({
  value,
  defaultValue = DEFAULT,
  onChange,
  ...props
}: NumberFieldProps) {
  const state = useControlled(value, defaultValue, onChange);
  return h(Raw, {
    ...props,
    value: state.value,
    onTcValueChange: (e: CustomEvent<{ value: number | null }>) =>
      state.handler(e.detail.value, e),
  });
}
