import { commonEnds, editScript, type DiffOp } from "./text-diff";

/*
 * A small word diff for short texts – a prompt and its rewrite (prompt-enhancer). Words, runs of whitespace and
 * single punctuation marks are the tokens; Myers' edit script (text-diff.ts) finds the changes, and they're grouped
 * into runs of kept, removed and added text. Past the budget the changed middle becomes one replacement.
 * inline-diff has the full version, with review state, for long prose.
 */

/** A run of text: kept as it was, removed from the first text or added in the second */
export type WordRun = { kind: "same" | "removed" | "added"; text: string };

const TOKEN = /\s+|[\p{L}\p{N}_'’]+|[^\s\p{L}\p{N}_]/gu;
const KIND = ["same", "removed", "added"] as const;

/** The runs that turn `before` into `after`. `maxEdits` caps the search; past it the middle is replaced whole */
export function wordDiff(before: string, after: string, maxEdits = 400): WordRun[] {
  const a = before.match(TOKEN) ?? [];
  const b = after.match(TOKEN) ?? [];
  const { pre, suf } = commonEnds(a, b);
  const x = a.slice(pre, a.length - suf);
  const y = b.slice(pre, b.length - suf);
  const ops: DiffOp[] = a.slice(0, pre).map((s) => ({ t: 0, s }));
  const script = editScript(x, y, Math.min(x.length + y.length, maxEdits));
  if (script) ops.push(...script);
  else {
    x.forEach((s) => ops.push({ t: 1, s }));
    y.forEach((s) => ops.push({ t: 2, s }));
  }
  a.slice(a.length - suf).forEach((s) => ops.push({ t: 0, s }));

  // A space alone between two changes joins them: "a lot faster" → "twice as fast" reads as one edit
  for (let i = 1; i < ops.length - 1; i++) {
    if (ops[i].t === 0 && /^\s+$/.test(ops[i].s) && ops[i - 1].t !== 0 && ops[i + 1].t !== 0) {
      ops.splice(i, 1, { t: 1, s: ops[i].s }, { t: 2, s: ops[i].s });
      i++;
    }
  }

  // Group: within a change, everything removed comes before everything added
  const runs: WordRun[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) runs.push({ kind: "removed", text: removed });
    if (added) runs.push({ kind: "added", text: added });
    removed = added = "";
  };
  for (const op of ops) {
    if (op.t === 1) removed += op.s;
    else if (op.t === 2) added += op.s;
    else {
      flush();
      const last = runs[runs.length - 1];
      if (last?.kind === "same") last.text += op.s;
      else runs.push({ kind: KIND[0], text: op.s });
    }
  }
  flush();
  return runs;
}

/** How many changes the runs hold – a removal next to an addition counts once */
export function changeCount(runs: WordRun[]) {
  let n = 0;
  runs.forEach((r, i) => {
    if (r.kind === "same" || !r.text.trim()) return;
    if (r.kind === "added" && runs[i - 1]?.kind === "removed") return;
    n++;
  });
  return n;
}
