import * as React from "react";
import { RawSuccessCheck } from "./raw/success-check";

/** A small tick that draws itself once. The ref receives the element */
export const SuccessCheck = RawSuccessCheck;
export type SuccessCheckProps = React.ComponentProps<typeof SuccessCheck>;
