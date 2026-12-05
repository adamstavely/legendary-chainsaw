/*
 * Myers' O(ND) diff over sequences of strings (words, tokens or lines), shared by inline-diff (and code-block through
 * it) and diff-viewer (audit/shared-internals-adr.md). The callers tokenize, budget and group; this finds the edits.
 */

/** One step of an edit script: 0 equal, 1 removed, 2 inserted */
export type DiffOp = { t: 0 | 1 | 2; s: string };

/** How many items a and b share at the start, and then at the end */
export function commonEnds(a: readonly string[], b: readonly string[]) {
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  return { pre, suf };
}

/** The number of edits (removals plus insertions) from x to y, or null when it's more than maxD. Forward Myers only:
 *  no trace is kept, so it's cheap enough to count the changes in long files */
export function editDistance(x: readonly string[], y: readonly string[], maxD: number): number | null {
  const n = x.length;
  const m = y.length;
  const off = maxD + 1;
  // v[off + k] is the furthest x on diagonal k after d edits; the first d that reaches the end is the shortest
  const v = new Int32Array(2 * maxD + 3);
  for (let d = 0; d <= maxD; d++) {
    for (let k = -d; k <= d; k += 2) {
      let i = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let j = i - k;
      while (i < n && j < m && x[i] === y[j]) {
        i++;
        j++;
      }
      v[off + k] = i;
      if (i >= n && j >= m) return d;
    }
  }
  return null;
}

/** Myers' O(ND) shortest edit script from x to y, or null when it needs more than maxD edits */
export function editScript(x: readonly string[], y: readonly string[], maxD: number): DiffOp[] | null {
  const n = x.length;
  const m = y.length;
  const off = maxD + 1;
  // v[off + k]: how far along x the furthest path on diagonal k (= i − j) reaches; trace[d] keeps it after d edits
  const v = new Int32Array(2 * maxD + 3);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= maxD; d++) {
    for (let k = -d; k <= d; k += 2) {
      let i = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let j = i - k;
      while (i < n && j < m && x[i] === y[j]) {
        i++;
        j++;
      }
      v[off + k] = i;
      if (i >= n && j >= m) {
        trace.push(v.slice(off - d, off + d + 1));
        return backtrack(x, y, trace);
      }
    }
    trace.push(v.slice(off - d, off + d + 1));
  }
  return null;
}

/** Walks the trace back from the end, emitting the edit script in order */
function backtrack(x: readonly string[], y: readonly string[], trace: Int32Array[]): DiffOp[] {
  const out: DiffOp[] = [];
  let i = x.length;
  let j = y.length;
  for (let d = trace.length - 1; d > 0; d--) {
    const prev = trace[d - 1]; // diagonals −(d−1)…d−1, at index k + d − 1
    const k = i - j;
    const down = k === -d || (k !== d && prev[k - 1 + d - 1] < prev[k + 1 + d - 1]);
    const pk = down ? k + 1 : k - 1;
    const pi = prev[pk + d - 1];
    const pj = pi - pk;
    while (i > pi && j > pj) {
      out.push({ t: 0, s: x[--i] });
      j--;
    }
    if (down) out.push({ t: 2, s: y[--j] });
    else out.push({ t: 1, s: x[--i] });
  }
  while (i > 0 && j > 0) {
    out.push({ t: 0, s: x[--i] });
    j--;
  }
  return out.reverse();
}
