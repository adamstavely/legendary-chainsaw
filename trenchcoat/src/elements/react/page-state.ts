import * as React from "react";
import { RawPageState } from "./raw/page-state";

export type { PageStateKind, PageStateAction, PageStateActionEvent } from "../page-state";
export { pageStateWords } from "../page-state";

/** Page state illustration – nothing found, offline, something wrong, link expired and the rest – with its words as real text and an optional call to action (`action`, `secondaryAction`, `onTcAction`). The ref receives the element */
export const PageState = RawPageState;
export type PageStateProps = React.ComponentProps<typeof PageState>;
