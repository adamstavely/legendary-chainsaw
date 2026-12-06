import * as React from "react";
import { type MarkdownLinkClick } from "../markdown";
import { h } from "./internal";
import { RawMarkdown } from "./raw/markdown";

export type { MarkdownAlign, MarkdownBlock, MarkdownInline, MarkdownLabels, MarkdownLinkClick, MarkdownListItem } from "../markdown";
export { defaultMarkdownLabels, parseMarkdown, MarkdownStream } from "../markdown";

type RawMarkdownProps = React.ComponentProps<typeof RawMarkdown>;

export type MarkdownOwnProps = {
  /** The Markdown to render; may grow every render while it streams */
  content?: string;
  /** A link was clicked. Return false to stop the browser following it (and route it yourself) */
  onLinkClick?: (link: MarkdownLinkClick) => void | boolean;
};
export type MarkdownProps = Omit<RawMarkdownProps, keyof MarkdownOwnProps | "onTcLinkClick" | "children"> & MarkdownOwnProps;

/** Markdown rendered as prose, safe to stream: only the last block is parsed again, nothing half-typed flashes, raw HTML is escaped and links are checked. */
export function Markdown({ content = "", onLinkClick, ...props }: MarkdownProps) {
  return h(RawMarkdown, {
    ...props,
    content,
    onTcLinkClick: (e: CustomEvent<MarkdownLinkClick>) => {
      if (onLinkClick?.(e.detail) === false) e.preventDefault();
    },
  });
}
