import * as React from "react";
import { type ValidityLocateDetail } from "../validity-badge";
import { h } from "./internal";
import { RawValidityBadge } from "./raw/validity-badge";

export type { ValidityBand, ValidityInfo, ValidityLocateDetail, ValidityProfile, ValidityProfileName, ValidityTime } from "../validity-badge";
export { VALIDITY_BANDS, VALIDITY_PROFILES, validityAge, validityBand, validityTime } from "../validity-badge";

type RawValidityBadgeProps = React.ComponentProps<typeof RawValidityBadge>;
export type ValidityBadgeProps = Omit<RawValidityBadgeProps, "for" | "onTcLocate"> & {
  /** Strip: the id of the document whose paragraphs the bars line up with (the element's `for`) */
  htmlFor?: string;
  /** Strip: called when a bar is clicked or activated from the keyboard, with the paragraph it stands for */
  onLocate?: (detail: ValidityLocateDetail) => void;
};

export function ValidityBadge({ htmlFor, onLocate, ...props }: ValidityBadgeProps) {
  return h(RawValidityBadge, {
    ...props,
    for: htmlFor ?? "",
    onTcLocate: (e: CustomEvent<ValidityLocateDetail>) => onLocate?.(e.detail),
  });
}
