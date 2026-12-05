import * as React from "react";
import { RawModelWheel } from "./raw/model-wheel";

export type { WheelModel } from "../model-wheel";
/** The default models (the React module's `defaultModels` – renamed, since the chat composer's wrapper exports that name) */
export { modelWheelDefaults } from "../model-wheel";

/** AI model names on a turning drum; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const ModelWheel = RawModelWheel;
export type ModelWheelProps = React.ComponentProps<typeof ModelWheel>;
