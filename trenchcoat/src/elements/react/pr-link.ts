import * as React from "react";
import { RawPrLink } from "./raw/pr-link";

export type { PrLinkLabels, PrLinkState } from "../pr-link";

/** A pull request in running text, with its card on hover or focus. The ref receives the element */
export const PrLink = RawPrLink;
export type PrLinkProps = React.ComponentProps<typeof PrLink>;
