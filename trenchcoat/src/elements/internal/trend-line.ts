/*
 * Trend values from page data, for <tc-sparkline>: null, undefined, "" and anything not numeric are a gap, not 0.
 *
 *   hasTrend(item.trend) ? html`<tc-sparkline .values=${item.trend.map((v) => (Number.isFinite(trendValue(v)) ? trendValue(v) : null))}>` : nothing
 */

/** A trend value as a number: null, undefined, "" and anything not numeric are a gap (NaN), not 0 */
export const trendValue = (v: unknown) => (typeof v === "number" ? v : v === null || v === undefined || v === "" ? NaN : Number(v));
/** Whether a trend has a line to draw: at least two values that are numbers */
export const hasTrend = (trend: readonly unknown[] | undefined) => (trend ?? []).filter((v) => Number.isFinite(trendValue(v))).length > 1;
