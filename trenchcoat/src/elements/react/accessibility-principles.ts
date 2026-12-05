import * as React from "react";
import { RawAccessibilityPrinciples } from "./raw/accessibility-principles";

export type { AccessibilityPrinciplesLabels } from "../accessibility-principles";
export { defaultAccessibilityPrinciplesLabels } from "../accessibility-principles";

/** Accessibility Principles illustration: four needs, the four principles that serve them, and the connectors between */
export const AccessibilityPrinciples = RawAccessibilityPrinciples;
export type AccessibilityPrinciplesProps = React.ComponentProps<typeof AccessibilityPrinciples>;
