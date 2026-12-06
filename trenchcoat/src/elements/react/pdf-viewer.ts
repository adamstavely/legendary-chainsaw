import type * as React from "react";
import type { PdfActiveHighlightChange, PdfHighlight, PdfPageChange } from "../pdf-viewer";
import { h, useControlled } from "./internal";
import { RawPdfViewer } from "./raw/pdf-viewer";

export type { PdfPage, PdfRect, PdfHighlightTone, PdfHighlight, PdfPageChange, PdfActiveHighlightChange } from "../pdf-viewer";

type RawPdfViewerProps = React.ComponentProps<typeof RawPdfViewer>;

export type PdfViewerOwnProps = {
  /** Names the document */
  title?: string;
  /** The page shown, from 1. Controlled when defined – pass back what onPageChange reports */
  page?: number;
  /** The first page shown when uncontrolled */
  defaultPage?: number;
  /** The page changed – Previous / Next, the page field, a thumbnail, a passage on another page, or scrolling */
  onPageChange?: (page: number) => void;
  /** The passage picked, by id. Controlled when defined */
  activeHighlight?: string | null;
  /** The passage picked at first when uncontrolled */
  defaultActiveHighlight?: string | null;
  /** A passage was picked in the list or on the page */
  onActiveHighlightChange?: (activeHighlight: string | null, highlight: PdfHighlight | null) => void;
};
export type PdfViewerProps = Omit<RawPdfViewerProps, keyof PdfViewerOwnProps | "heading" | "onTcPageChange" | "onTcActiveHighlightChange"> & PdfViewerOwnProps;

/** A document with the passages an answer cites highlighted on its pages: page through, zoom, and jump to each passage. */
export function PdfViewer({ title = "Document", page, defaultPage = 1, onPageChange, activeHighlight, defaultActiveHighlight = null, onActiveHighlightChange, highlights = [], ...props }: PdfViewerProps) {
  const p = useControlled(page, defaultPage, onPageChange);
  const a = useControlled<string | null>(activeHighlight, defaultActiveHighlight, (id) => onActiveHighlightChange?.(id, highlights.find((x) => x.id === id) ?? null));
  return h(RawPdfViewer, {
    ...props,
    heading: title,
    highlights,
    page: p.value,
    onTcPageChange: (e: CustomEvent<PdfPageChange>) => p.handler(e.detail.page, e),
    activeHighlight: a.value,
    onTcActiveHighlightChange: (e: CustomEvent<PdfActiveHighlightChange>) => a.handler(e.detail.activeHighlight, e),
  });
}
