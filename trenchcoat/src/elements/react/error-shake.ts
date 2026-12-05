import * as React from "react";
import { RawErrorShake } from "./raw/error-shake";

/** Wraps a field and shakes it once, with an error outline and message, when it turns invalid. The ref receives the element */
export const ErrorShake = RawErrorShake;
export type ErrorShakeProps = React.ComponentProps<typeof ErrorShake>;
