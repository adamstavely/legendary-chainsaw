import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A fictional research institute's nightly CSV import failed: a Node error with its cause, the project's own frames
   standing out and the library ones folded. A Python version of the same failure shows a chained exception with
   source lines. */

const NODE = `TypeError: Cannot read properties of undefined (reading 'trim')
    at parseRow (/srv/pipeline/src/import/rows.ts:42:18)
    at Array.map (<anonymous>)
    at importCsv (/srv/pipeline/src/import/csv.ts:88:11)
    at Parser.__onRecord (/srv/pipeline/node_modules/csv-parse/dist/index.js:412:21)
    at Parser.__parse (/srv/pipeline/node_modules/csv-parse/dist/index.js:288:9)
    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)
    at runJob (/srv/pipeline/src/jobs/nightly.ts:17:5) {
  [cause]: RangeError: Row 1,204 has 9 columns, expected 8
      at checkWidth (/srv/pipeline/src/import/schema.ts:31:11)
      at validate (/srv/pipeline/src/import/schema.ts:12:3)
}`;

const PYTHON = `Traceback (most recent call last):
  File "/srv/etl/load.py", line 52, in read_rows
    depth = float(row["depth_m"])
            ^^^^^^^^^^^^^^^^^^^^^
ValueError: could not convert string to float: 'n/a'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "/srv/etl/nightly.py", line 18, in <module>
    run(date="2026-12-04")
  File "/srv/etl/load.py", line 77, in run
    rows = read_rows(path)
  File "/usr/lib/python3.12/site-packages/etl_kit/retry.py", line 31, in wrapper
    return fn(*args, **kwargs)
ImportError: Row 1,204 of survey-sites.csv could not be loaded`;

export default function Demo({ ui }: { ui: typeof UI }) {
  const { StackTrace } = ui;
  const [python, setPython] = useState(false);
  const [opened, setOpened] = useState("");
  return (
    <div style={{ width: "100%", maxWidth: 720, display: "grid", gap: 8 }}>
      <StackTrace
        stack={python ? PYTHON : NODE}
        projectRoot={python ? "/srv/etl" : "/srv/pipeline"}
        onOpenFrame={(f) => setOpened(`${f.file}:${f.line}`)}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {opened ? `Opened ${opened}. ` : "Open a frame, or unfold the library frames. "}
        <button type="button" style={textButton} onClick={() => setPython((p) => !p)}>
          {python ? "Show the Node error" : "Show the Python error"}
        </button>
      </div>
    </div>
  );
}
