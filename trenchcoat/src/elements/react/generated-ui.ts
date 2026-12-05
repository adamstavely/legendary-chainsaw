import * as React from "react";
import { type GeneratedUiActionDetail, type GeneratedUiComponentEvent, type GeneratedUiSpecCheck } from "../generated-ui";
import { h } from "./internal";
import { RawGeneratedUi } from "./raw/generated-ui";

export type {
  GeneratedUiAction,
  GeneratedUiActionDetail,
  GeneratedUiBlock,
  GeneratedUiCallout,
  GeneratedUiChart,
  GeneratedUiColumn,
  GeneratedUiComponent,
  GeneratedUiComponentEvent,
  GeneratedUiField,
  GeneratedUiFieldKind,
  GeneratedUiForm,
  GeneratedUiGroup,
  GeneratedUiIssue,
  GeneratedUiMetric,
  GeneratedUiOption,
  GeneratedUiSpec,
  GeneratedUiTable,
  GeneratedUiText,
  GeneratedUiTone,
  GeneratedUiValue,
} from "../generated-ui";

type RawGeneratedUiProps = React.ComponentProps<typeof RawGeneratedUi>;
export type GeneratedUiProps = Omit<RawGeneratedUiProps, "onTcAction" | "onTcSpecCheck" | "onTcComponentEvent"> & {
  /** Called when a form is submitted (with its values) or an action button is pressed */
  onAction?: (action: GeneratedUiActionDetail) => void;
  /** Called once the spec settles with the blocks that fell back to text, and why */
  onSpecCheck?: (issues: GeneratedUiSpecCheck["issues"]) => void;
  /** Called when a component the model placed fires one of its events; return false to prevent it (when it can be) */
  onComponentEvent?: (event: GeneratedUiComponentEvent) => boolean | void;
};

export function GeneratedUi({ onAction, onSpecCheck, onComponentEvent, ...props }: GeneratedUiProps) {
  return h(RawGeneratedUi, {
    ...props,
    onTcAction: (e: CustomEvent<GeneratedUiActionDetail>) => onAction?.(e.detail),
    onTcSpecCheck: (e: CustomEvent<GeneratedUiSpecCheck>) => onSpecCheck?.(e.detail.issues),
    onTcComponentEvent: (e: CustomEvent<GeneratedUiComponentEvent>) => {
      if (onComponentEvent?.(e.detail) === false) e.preventDefault();
    },
  });
}
