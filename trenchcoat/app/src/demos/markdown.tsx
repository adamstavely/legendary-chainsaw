import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* An assistant's answer about a fictional research institute's nightly CSV import, streaming in a few characters a
   frame: a heading, a table, a task list, a quote and a fenced fix – each block settles as the next one starts. */

const ANSWER = `## Why last night's import stopped

The **survey-sites** import read 1,203 rows, then failed on row 1,204: it has *nine* columns where the schema expects eight. The extra column is a stray \`;\` in the notes field.

| Step | Rows | Status |
|:--|--:|:-:|
| Read CSV | 1,204 | Done |
| Validate | 1,203 | Failed |
| Load | 0 | Skipped |

### What to do

1. Quote the notes field in the export.
2. Re-run the import for **2026-12-04**.
   - Rows already loaded are skipped, so it's safe to run twice.

- [x] Found the row
- [ ] Fixed the export
- [ ] Re-ran the import

> The schema hasn't changed since March – this is a data problem, not a code one.

\`\`\`python
writer = csv.writer(out, quoting=csv.QUOTE_NONNUMERIC)
writer.writerows(rows)
\`\`\`

See the [import runbook](https://example.org/runbooks/import) for the full steps. Raw HTML like <b>this</b> stays text.`;

export default function Demo({ ui }: { ui: typeof UI }) {
  const { Markdown } = ui;
  const [shown, setShown] = useState(ANSWER.length);
  const [clicked, setClicked] = useState("");
  const streaming = shown < ANSWER.length;

  useEffect(() => {
    if (!streaming) return;
    const t = setTimeout(() => setShown((n) => Math.min(ANSWER.length, n + 9)), 24);
    return () => clearTimeout(t);
  }, [shown, streaming]);

  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gap: 12 }}>
      <Markdown
        content={ANSWER.slice(0, shown)}
        streaming={streaming}
        headingOffset={1}
        onLinkClick={(link) => {
          setClicked(link.href);
          return false;
        }}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {clicked ? `Would open ${clicked}. ` : "Click the link, or watch it stream: nothing half-typed flashes. "}
        <button type="button" style={textButton} onClick={() => setShown(0)}>
          Stream it again
        </button>
      </div>
    </div>
  );
}
