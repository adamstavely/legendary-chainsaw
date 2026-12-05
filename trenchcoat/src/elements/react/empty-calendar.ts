import * as React from "react";
import { RawEmptyCalendar } from "./raw/empty-calendar";

/** Stacked empty calendar cards; `label` makes it an image, otherwise it is decorative. The ref receives the element */
export const EmptyCalendar = RawEmptyCalendar;
export type EmptyCalendarProps = React.ComponentProps<typeof EmptyCalendar>;
