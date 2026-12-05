import * as React from "react";
import { type CitationOpen } from "../citation-badge";
import { h } from "./internal";
import { RawCitationBadge } from "./raw/citation-badge";

export type { CitationIcon, CitationRow, CitationTone } from "../citation-badge";
export { defaultCitationRows } from "../citation-badge";

type RawProps = React.ComponentProps<typeof RawCitationBadge>;
export type CitationBadgeProps = Omit<RawProps, "onTcOpen" | "children"> & {
  /** The badge was opened (with `href` or `openable`); return false to stop a link being followed */
  onOpen?: (href?: string) => boolean | void;
};

export function CitationBadge({ onOpen, ...props }: CitationBadgeProps) {
  return h(RawCitationBadge, {
    ...props,
    onTcOpen: (e: CustomEvent<CitationOpen>) => {
      if (onOpen?.(e.detail.href) === false) e.preventDefault();
    },
  });
}
