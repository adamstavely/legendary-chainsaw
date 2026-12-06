/* <tc-candlestick-chart>'s candles: the moving averages and merging neighbours when there are too many for the width */

export type Candle<T> = {
  /** The first row's place in the sorted rows */
  i: number;
  /** How many rows it merges */
  span: number;
  key: string;
  label: string;
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  datum: T;
};

/** At most three moving averages, each with its own ink and dash */
export const MA_MAX = 3;
/** The moving-average periods to draw: 2 or more, fewer than the candles, the first three */
export function maPeriods(ma: readonly number[] | undefined, count: number): number[] {
  return (ma ?? []).filter((d) => d >= 2 && d < count).slice(0, MA_MAX);
}

/** A simple moving average; the first period − 1 are NaN */
export function movingAverage(values: readonly number[], period: number): number[] {
  const out = new Array<number>(values.length).fill(NaN);
  if (period < 1) return out;
  let sum = 0;
  for (let k = 0; k < values.length; k++) {
    sum += values[k];
    if (k >= period) sum -= values[k - period];
    if (k >= period - 1) out[k] = sum / period;
  }
  return out;
}

/** Neighbouring candles merged so there are at most `max`: the first open, the last close, the extreme high and low */
export function mergeCandles<T>(cs: Candle<T>[], max: number): Candle<T>[] {
  if (cs.length <= max || max < 2) return cs;
  const size = Math.ceil(cs.length / max);
  const out: Candle<T>[] = [];
  for (let a = 0; a < cs.length; a += size) {
    const g = cs.slice(a, a + size);
    const first = g[0];
    const last = g[g.length - 1];
    let h = -Infinity;
    let l = Infinity;
    let v = 0;
    let hasV = false;
    for (const q of g) {
      h = Math.max(h, q.h);
      l = Math.min(l, q.l);
      if (Number.isFinite(q.v)) {
        v += q.v;
        hasV = true;
      }
    }
    out.push({ i: first.i, span: g.reduce((s, q) => s + q.span, 0), key: first.key, label: g.length > 1 ? `${first.label} – ${last.label}` : first.label, t: first.t, o: first.o, h, l, c: last.c, v: hasV ? v : NaN, datum: last.datum });
  }
  return out;
}
