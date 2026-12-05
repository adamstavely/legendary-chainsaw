import * as React from "react";
import { type DissolveClearDetail } from "../dissolve-clear";
import { RawDissolveClear as Raw } from "./raw/dissolve-clear";

export type { DissolveClearDetail } from "../dissolve-clear";

export type DissolveClearProps = Omit<React.ComponentProps<typeof Raw>, "onTcClear"> & {
  /** Called before the field clears with the text it had; return false to keep the text */
  onClear?: (value: string) => boolean | void;
};

/** A clear button for a text input whose text dissolves as it's cleared. Wrap the page's own input */
export function DissolveClear({ onClear, ...props }: DissolveClearProps) {
  return React.createElement(Raw, {
    ...props,
    onTcClear: (e: CustomEvent<DissolveClearDetail>) => {
      if (onClear?.(e.detail.value) === false) e.preventDefault();
    },
  });
}
