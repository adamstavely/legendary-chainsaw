import * as React from "react";
import { RawConfetti } from "./raw/confetti";

export type { ConfettiDone, ConfettiOptions, ConfettiOrigin } from "../confetti";

/** A celebration burst of confetti. The ref receives the element – call ref.current.fire() */
export const Confetti = RawConfetti;
export type ConfettiProps = React.ComponentProps<typeof Confetti>;
