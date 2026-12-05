import * as React from "react";
import { RawLogoCluster } from "./raw/logo-cluster";

export type { ClusterLogo } from "../logo-cluster";

/** A brand mark with logos around it; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const LogoCluster = RawLogoCluster;
export type LogoClusterProps = React.ComponentProps<typeof LogoCluster>;
