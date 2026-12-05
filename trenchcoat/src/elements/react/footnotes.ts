import * as React from "react";
import { type FootnotesNavigate } from "../footnotes";
import { h } from "./internal";
import { RawFootnotes } from "./raw/footnotes";

export type { FootnoteNote, FootnotesNavigate } from "../footnotes";

type RawProps = React.ComponentProps<typeof RawFootnotes>;
export type FootnotesProps = Omit<RawProps, "heading" | "onTcNavigate" | "children"> & {
  /** The heading ("Notes" by default), and the region's name */
  title?: string;
  /** A note's link was clicked; call `event.preventDefault()` to route it yourself instead of following the link */
  onNavigate?: (href: string, id: string, event: CustomEvent<FootnotesNavigate>) => void;
};

/** A quiet card of caveats and notes under a page's charts */
export function Footnotes({ title, onNavigate, ...props }: FootnotesProps) {
  return h(RawFootnotes, {
    ...props,
    heading: title ?? "Notes",
    onTcNavigate: (e: CustomEvent<FootnotesNavigate>) => onNavigate?.(e.detail.href, e.detail.id, e),
  });
}
