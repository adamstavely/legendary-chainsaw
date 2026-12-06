import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { CommitItem } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* The main branch of a research institute's analysis repo: a release tag, a merge that folds three commits, failed and
   running checks. Two commits start picked for comparing; Load more adds an older day. */

const NOW = Date.UTC(2026, 10, 12, 16, 0);
const H = 3_600_000;
const START: CommitItem[] = [
  { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate the moisture sensors' drift correction", author: "Imani Okafor", time: NOW - 1.5 * H, checks: "running", refs: ["HEAD", "main"] },
  {
    sha: "4f2c9e1a7b3d8065c912",
    subject: "Merge branch 'feature/plot-maps'",
    author: "Tomás Herrera",
    time: NOW - 4 * H,
    checks: "passed",
    merge: {
      branch: "feature/plot-maps",
      commits: [
        { sha: "b7d0a3c94e1f62857a0d", subject: "Draw plot boundaries from the survey file", author: "Tomás Herrera", time: NOW - 26 * H, checks: "passed" },
        { sha: "e15c8f20d9a47b3c6e81", subject: "Colour plots by rotation group", author: "Tomás Herrera", time: NOW - 27 * H, checks: "passed" },
        { sha: "07a6b2d1f4c39e8850b2", subject: "Add a legend for the rotation groups", author: "Lena Fischer", time: NOW - 28 * H, checks: "passed" },
      ],
    },
  },
  { sha: "d83b5a1e6c0f9247d1a4", subject: "Fix the nitrogen totals for plots with missing readings", body: "Missing readings were counted as zero, which pulled the averages down for three plots.\n\nThey are now left out of the average and flagged in the export.", author: "Lena Fischer", time: NOW - 25 * H, checks: "failed" },
  { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: NOW - 30 * H, checks: "passed", refs: ["v2.4.0"] },
];
const OLDER: CommitItem[] = [
  { sha: "5e7d1b9a0c34f2861b7e", subject: "Export the season summary as CSV", author: "Ravi Menon", time: NOW - 74 * H, checks: "passed" },
  { sha: "c0b84f2e7a915d36a0f8", subject: "Update the field-team roster", author: "Ravi Menon", time: NOW - 76 * H, checks: "none" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { CommitHistory } = ui;
  const [commits, setCommits] = useState(START);
  const [loading, setLoading] = useState(false);
  const more = commits.length === START.length;
  return (
    <div style={{ width: "100%", maxWidth: 620, display: "grid", gap: 12 }}>
      <CommitHistory
        branch="main"
        commits={commits}
        now={NOW}
        defaultSelected={["d83b5a1e6c0f9247d1a4", "9c41e07d2b6a5f18e3c0"]}
        hasMore={more}
        loading={loading}
        onTcLoadMore={() => {
          setLoading(true);
          setTimeout(() => {
            setCommits((c) => [...c, ...OLDER]);
            setLoading(false);
          }, 600);
        }}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Open the merge to see the commits it brought in.{" "}
        <button type="button" style={textButton} onClick={() => setCommits(START)}>
          Start again
        </button>
      </div>
    </div>
  );
}
