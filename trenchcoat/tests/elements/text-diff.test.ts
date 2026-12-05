/*
 * The shared Myers diff in src/elements/internal/text-diff.ts (audit/shared-internals-adr.md), used by inline-diff,
 * code-block (through inline-diff) and diff-viewer.
 */
import { describe, expect, test } from "vitest";
import { commonEnds, editDistance, editScript, type DiffOp } from "../../src/elements/internal/text-diff";

const chars = (s: string) => [...s];
/** Applies a script to x, checking every step against x and y */
function apply(x: string[], y: string[], ops: DiffOp[]) {
  const out: string[] = [];
  let i = 0;
  for (const op of ops) {
    if (op.t === 0) expect(op.s).toBe(x[i++]);
    if (op.t === 1) expect(op.s).toBe(x[i++]);
    if (op.t !== 1) out.push(op.s);
  }
  expect(i).toBe(x.length);
  expect(out).toEqual(y);
}

describe("text-diff", () => {
  test("commonEnds counts the shared start, then the shared end of what's left", () => {
    expect(commonEnds(chars("abcxyz"), chars("abQyz"))).toEqual({ pre: 2, suf: 2 });
    expect(commonEnds(chars("aaa"), chars("aa"))).toEqual({ pre: 2, suf: 0 });
    expect(commonEnds([], chars("ab"))).toEqual({ pre: 0, suf: 0 });
  });

  test("editDistance is the shortest number of removals plus insertions", () => {
    expect(editDistance(chars("abcabba"), chars("cbabac"), 13)).toBe(5);
    expect(editDistance(chars("same"), chars("same"), 8)).toBe(0);
    expect(editDistance([], chars("abc"), 3)).toBe(3);
  });

  test("editDistance gives up past maxD", () => {
    expect(editDistance(chars("abcabba"), chars("cbabac"), 4)).toBeNull();
  });

  test("editScript turns x into y with as many edits as editDistance counts", () => {
    for (const [a, b] of [["abcabba", "cbabac"], ["the quick fox", "a quick brown fox"], ["", "new"], ["old", ""]]) {
      const x = chars(a);
      const y = chars(b);
      const ops = editScript(x, y, x.length + y.length)!;
      apply(x, y, ops);
      expect(ops.filter((o) => o.t !== 0).length).toBe(editDistance(x, y, x.length + y.length));
    }
  });

  test("editScript gives up past maxD", () => {
    expect(editScript(chars("abcdef"), chars("uvwxyz"), 3)).toBeNull();
  });
});
