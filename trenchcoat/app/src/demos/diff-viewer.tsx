import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { DiffFile, DiffStep } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* The changes on a branch of a research institute's sample tracker. */

const SAMPLE_CHANGES: DiffFile[] = [
  {
    path: "src/alerts/gaps.ts",
    before: 'export function findGaps(log: Reading[]) {\n  const gaps = [];\n  for (let i = 1; i < log.length; i++) {\n    if (log[i].at - log[i - 1].at > HOUR) gaps.push(log[i]);\n  }\n  return gaps;\n}\n',
    after: 'export function findGaps(log: Reading[], limit = HOUR) {\n  const gaps: Gap[] = [];\n  for (let i = 1; i < log.length; i++) {\n    const missing = log[i].at - log[i - 1].at;\n    if (missing > limit) gaps.push({ from: log[i - 1].at, missing });\n  }\n  return gaps;\n}\n',
  },
  { path: "tests/gaps.test.ts", after: 'import { findGaps } from "../src/alerts/gaps";\n\ntest("finds a two-hour gap", () => {\n  expect(findGaps(LOG)).toHaveLength(1);\n});\n' },
  { path: "src/alerts/legacy.ts", before: "export const OLD_LIMIT = 3600;\n" },
  { path: "docs/freezer-map.png", binary: true },
];

/* A grant report drafted over a week at the same institute, one edit at a time */
const AIMS_1 = "# Aims\n\nWe will study how samples warm in transit.\n";
const AIMS_2 = "# Aims\n\nWe will measure how fast samples warm in transit,\nand which routes keep them below 8 °C.\n";
const AIMS_3 = "# Aims\n\nWe will measure how fast samples warm in transit,\nand which routes keep them below 8 °C.\n\nSuccess: a route map the courier team can use by March.\n";
const BUDGET = "# Budget\n\n- Loggers: 40 × 35 = 1,400\n- Courier runs: 12 × 90 = 1,080\n";
const REPORT_EDITS: DiffStep[] = [
  { id: "r1", label: "Drafted the aims", author: "Ada Okafor", at: "May 1 · 09:40", files: [{ path: "report/aims.md", after: AIMS_1 }] },
  { id: "r2", label: "Made the aims measurable", author: "Lin Park", at: "May 2 · 14:05", files: [{ path: "report/aims.md", before: AIMS_1, after: AIMS_2 }] },
  { id: "r3", label: "Added the budget", author: "Ada Okafor", at: "May 3 · 11:20", files: [{ path: "report/budget.md", after: BUDGET }] },
  { id: "r4", label: "Said what success looks like", author: "Sam Reyes", at: "May 6 · 16:55", files: [{ path: "report/aims.md", before: AIMS_2, after: AIMS_3 }] },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { DiffViewer } = ui;
  const [round, setRound] = useState(0);
  return (
    <div style={{ width: "100%", maxWidth: 680, display: "grid", gap: 8 }}>
      <DiffViewer key={round} description="cold-chain-alerts, compared with main" files={SAMPLE_CHANGES} defaultExpanded={[SAMPLE_CHANGES[0].path]} />
      <div style={{ ...caption, textAlign: "center" }}>
        Open a file to see its diff.{" "}
        <button type="button" style={textButton} onClick={() => setRound(round + 1)}>
          Start again
        </button>
      </div>
      <div style={{ marginTop: 24 }}>
        <DiffViewer key={round} title="Grant report, edit by edit" description="Step through the week's edits, or play them" steps={REPORT_EDITS} playMs={2200} />
      </div>
    </div>
  );
}
