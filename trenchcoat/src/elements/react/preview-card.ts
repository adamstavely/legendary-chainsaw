import * as React from "react";
import { h } from "./internal";
import { RawPreviewCard } from "./raw/preview-card";

export type { PreviewCardFit, PreviewCardOrientation } from "../preview-card";

type RawProps = React.ComponentProps<typeof RawPreviewCard>;
export type PreviewCardProps = Omit<RawProps, "heading"> & {
  /** The title, on one line */
  title?: string;
};

/** A gallery tile: a large preview above a title and a short description. Children are a live preview, inert and unread */
export function PreviewCard({ title, ...props }: PreviewCardProps) {
  return h(RawPreviewCard, { ...props, heading: title ?? "" });
}
