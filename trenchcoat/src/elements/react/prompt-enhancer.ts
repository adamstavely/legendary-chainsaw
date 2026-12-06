import * as React from "react";
import { type EnhancerDismiss, type EnhancerRequest, type EnhancerFn, type EnhancerUse, type EnhancerValueChange } from "../prompt-enhancer";
import { h, useControlled } from "./internal";
import { RawPromptEnhancer } from "./raw/prompt-enhancer";

export type { EnhancerFn, PromptEnhancerLabels, EnhancerSuggestion, EnhancerValueChange } from "../prompt-enhancer";
export { defaultPromptEnhancerLabels } from "../prompt-enhancer";

type RawProps = React.ComponentProps<typeof RawPromptEnhancer>;
type Owned = "enhance" | "stop" | "heading" | "value" | "suggestion" | "reasons" | "enhancer" | "onTcValueChange" | "onTcEnhance" | "onTcUse" | "onTcDismiss" | "children";
export type PromptEnhancerProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** The draft – controlled when given: every change reports the next text through onValueChange */
  value?: string;
  /** The draft on mount when `value` isn't controlled */
  defaultValue?: string;
  /** The draft changed – typing, Use this, Edit or Undo */
  onValueChange?: (value: string, reason: EnhancerValueChange["reason"]) => void;
  /** A suggestion to offer. The element clears it on Use this, Edit and Keep mine – clear yours in those callbacks
   *  too. Left out (undefined), the element keeps the one `enhance` wrote */
  suggestion?: string;
  /** Why the suggestion reads better; like `suggestion`, left out when undefined */
  reasons?: string[];
  /** Writes the suggestion from the draft; Stop or a new draft aborts `signal`. Reject to show the error */
  enhance?: EnhancerFn;
  /** Enhance was asked for; return false to write `suggestion` yourself (set `pending` meanwhile) */
  onEnhance?: (value: string) => boolean | void;
  /** The suggestion was taken with Use this – hand it to your composer */
  onUse?: (text: string) => void;
  /** Keep mine dropped the suggestion; return false to keep it */
  onDismiss?: (suggestion: string) => boolean | void;
};

export function PromptEnhancer({ title, value, suggestion, reasons, defaultValue = "", onValueChange, enhance, onEnhance, onUse, onDismiss, ...props }: PromptEnhancerProps) {
  const draft = useControlled<string>(value, defaultValue, undefined);
  return h(RawPromptEnhancer, {
    ...props,
    heading: title ?? "Prompt",
    value: draft.value,
    enhancer: enhance,
    // Set on every render by @lit/react, so only when given – an undefined would wipe the one `enhance` wrote
    ...(suggestion !== undefined ? { suggestion } : {}),
    ...(reasons !== undefined ? { reasons } : {}),
    onTcValueChange: (e: CustomEvent<EnhancerValueChange>) => {
      draft.handler(e.detail.value, e);
      onValueChange?.(e.detail.value, e.detail.reason);
    },
    onTcEnhance: (e: CustomEvent<EnhancerRequest>) => {
      if (onEnhance?.(e.detail.value) === false) e.preventDefault();
    },
    onTcUse: (e: CustomEvent<EnhancerUse>) => onUse?.(e.detail.text),
    onTcDismiss: (e: CustomEvent<EnhancerDismiss>) => {
      if (onDismiss?.(e.detail.suggestion) === false) e.preventDefault();
    },
  });
}
