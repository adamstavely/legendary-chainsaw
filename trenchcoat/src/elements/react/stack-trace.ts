import * as React from "react";
import { type StackTraceCopy, type StackTraceOpen } from "../stack-trace";
import { h } from "./internal";
import { RawStackTrace } from "./raw/stack-trace";

export type { StackError, StackFrame, StackSource, StackTraceCause, StackTraceCopy, StackTraceData, StackTraceLabels, StackTraceOpen } from "../stack-trace";
export { defaultStackTraceLabels, formatStack, isStackLibraryFrame, parseStack, stackDisplayFile } from "../stack-trace";

type RawStackTraceProps = React.ComponentProps<typeof RawStackTrace>;

export type StackTraceOwnProps = {
  /** A frame's file:line was pressed: open it in the app's editor or source viewer */
  onOpenFrame?: (frame: StackTraceOpen) => void;
  /** Copy was pressed. Return false to copy it yourself (nothing is written to the clipboard) */
  onCopyTrace?: (text: string) => void | boolean;
};
export type StackTraceProps = Omit<RawStackTraceProps, keyof StackTraceOwnProps | "onTcOpen" | "onTcCopy" | "children"> & StackTraceOwnProps;

/** An error and its stack: the message, the project's own frames with file:line buttons, library frames folded, source lines, and the "Caused by" chain. */
export function StackTrace({ onOpenFrame, onCopyTrace, ...props }: StackTraceProps) {
  return h(RawStackTrace, {
    ...props,
    onTcOpen: (e: CustomEvent<StackTraceOpen>) => onOpenFrame?.(e.detail),
    onTcCopy: (e: CustomEvent<StackTraceCopy>) => {
      if (onCopyTrace?.(e.detail.text) === false) e.preventDefault();
    },
  });
}
