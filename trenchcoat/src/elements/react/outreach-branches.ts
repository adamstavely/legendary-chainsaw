import * as React from "react";
import { RawOutreachBranches } from "./raw/outreach-branches";

/** Lines branching out to Gmail, Slack and Notion; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const OutreachBranches = RawOutreachBranches;
export type OutreachBranchesProps = React.ComponentProps<typeof OutreachBranches>;
