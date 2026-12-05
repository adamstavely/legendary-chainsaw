import * as React from "react";
import { type TerminalValueChange } from "../terminal";
import { h, useControlled } from "./internal";
import { RawTerminal } from "./raw/terminal";

export type { TerminalCommand, TerminalCopy, TerminalValueChange } from "../terminal";

type RawProps = React.ComponentProps<typeof RawTerminal>;
export type TerminalProps = Omit<RawProps, "heading" | "value" | "onTcValueChange" | "children"> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The text in the prompt – controlled when given */
  value?: string;
  /** The text in the prompt at first, when `value` isn't controlled */
  defaultValue?: string;
  /** The text in the prompt changed */
  onValueChange?: (value: string) => void;
};

export function Terminal({ title = "Terminal", value, defaultValue = "", onValueChange, ...props }: TerminalProps) {
  const v = useControlled<string>(value, defaultValue, onValueChange);
  return h(RawTerminal, {
    ...props,
    heading: title,
    value: v.value,
    onTcValueChange: (e: CustomEvent<TerminalValueChange>) => v.handler(e.detail.value, e),
  });
}
