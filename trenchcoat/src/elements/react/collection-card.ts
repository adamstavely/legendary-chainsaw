import * as React from "react";
import { h } from "./internal";
import { RawCollectionCard } from "./raw/collection-card";

export type { CollectionCardLabels, CollectionPreview } from "../collection-card";
export { defaultCollectionCardLabels } from "../collection-card";

type RawProps = React.ComponentProps<typeof RawCollectionCard>;
export type CollectionCardProps = Omit<RawProps, "heading"> & {
  /** The collection's name */
  title?: string;
};

/** A card that introduces a collection – previews, counts, a description, what's inside – and links into it */
export function CollectionCard({ title, ...props }: CollectionCardProps) {
  return h(RawCollectionCard, { ...props, heading: title ?? "" });
}
