import * as React from "react";
import { h } from "./internal";
import { RawAudienceMix } from "./raw/audience-mix";

export type { AudienceMixData, AudienceShare, AudienceSplit } from "../audience-mix";

type RawProps = React.ComponentProps<typeof RawAudienceMix>;
export type AudienceMixProps = Omit<RawProps, "heading" | "children"> & {
  /** The heading */
  title?: string;
};

export function AudienceMix({ title, ...props }: AudienceMixProps) {
  return h(RawAudienceMix, { ...props, heading: title ?? "Who is reading" });
}
