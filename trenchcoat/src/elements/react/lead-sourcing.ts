import * as React from "react";
import { RawLeadSourcing } from "./raw/lead-sourcing";

/** Lead Sourcing – decorative unless `label` describes it as an image */
export const LeadSourcing = RawLeadSourcing;
export type LeadSourcingProps = React.ComponentProps<typeof LeadSourcing>;
