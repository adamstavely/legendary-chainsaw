import * as React from "react";
import { RawEnrichmentOrbit } from "./raw/enrichment-orbit";

/** A tile in two rings with comets and orbiting nodes; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const EnrichmentOrbit = RawEnrichmentOrbit;
export type EnrichmentOrbitProps = React.ComponentProps<typeof EnrichmentOrbit>;
