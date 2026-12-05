import * as React from "react";
import { type ShareLink, type ShareLinksChange } from "../share-link-manager";
import { h, useControlled } from "./internal";
import { RawShareLinkManager } from "./raw/share-link-manager";

export type { ShareLink, ShareLinkCopy, ShareLinkManagerLabels, ShareLinkStatus, ShareLinksChange, ShareLinksChangeKind } from "../share-link-manager";
export { defaultShareLinkManagerLabels, shareLinkStatus } from "../share-link-manager";

type RawProps = React.ComponentProps<typeof RawShareLinkManager>;
type Owned = "heading" | "links" | "onTcLinksChange" | "children";
export type ShareLinkManagerProps = Omit<RawProps, Owned> & {
  /** The heading; by default "Share links" */
  title?: string;
  /** The links – controlled when given */
  links?: ShareLink[];
  /** The links on mount when `links` isn't controlled */
  defaultLinks?: ShareLink[];
  /** A link was revoked or its expiry changed */
  onLinksChange?: (links: ShareLink[], detail: ShareLinksChange) => void;
};

const NONE: ShareLink[] = [];

export function ShareLinkManager({ title, links, defaultLinks = NONE, onLinksChange, ...props }: ShareLinkManagerProps) {
  const l = useControlled<ShareLink[]>(links, defaultLinks, undefined);
  return h(RawShareLinkManager, {
    ...props,
    heading: title ?? "",
    links: l.value,
    onTcLinksChange: (e: CustomEvent<ShareLinksChange>) => {
      l.handler(e.detail.links, e);
      onLinksChange?.(e.detail.links, e.detail);
    },
  });
}
