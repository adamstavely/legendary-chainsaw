import { useEffect, useMemo, useRef, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { TextDetailsInfo, TextDetailsKind } from "../../../src/elements/react/text-details";
import { caption, textButton } from "../demo-kit";

/* A security-operations hand-over note at a fictional research institute with every kind of thing worth a card: an
   address, phone numbers, a link and a handle, a CVE, an IP address and a DOI, a place, a book's ISBN and times with a
   zone. A ticket number, a build version and a time without a zone look like the real thing and stay plain. The
   "directory" is a fake resolver in this file – no network: answers come back after a short wait, the help desk's
   number fails once (so its card offers Retry), and the rest are unknown. A moment after the page opens, the first
   card opens on its own. */

const TEXT = `Hand-over – night shift, 8 Nov

Incident lead is priya.natarajan@example.org (desk +44 20 7946 0958); facilities are on (555) 010-4477. Runbook: https://intranet.example.org/soc/runbook – ping @ops_lead before 07:30.

CVE-2026-0001 was exploited from 192.0.2.44; the write-up is doi:10.5555/example.2026.0142. The badge reader sits at the north mast, 57.0412, -3.6127.

The patch window is 06:00–07:00 UTC; Boston checks in at 9 am ET. Background reading: ISBN 978-0-306-40615-7. Ignore ticket 40817726512 and build v2.4.1.8.`;

const avatar = (bg: string, initials: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${bg}"/><text x="20" y="25" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#fff" text-anchor="middle">${initials}</text></svg>`)}`;
const cover = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96"><rect width="64" height="96" fill="#2f5d50"/><rect x="8" y="14" width="48" height="4" fill="#e8d9a8"/><rect x="8" y="24" width="34" height="3" fill="#e8d9a8"/></svg>`)}`;

const DIRECTORY: Record<string, TextDetailsInfo> = {
  "email:priya.natarajan@example.org": {
    name: "Priya Natarajan",
    summary: "Security operations lead, Harbour Research Institute.",
    avatar: avatar("#3b6ea5", "PN"),
    fields: [{ label: "Team", value: "Security operations" }],
    links: [{ label: "Directory entry", url: "https://directory.example.org/people/pn" }],
  },
  "phone:5550104477": { name: "Facilities help desk", fields: [{ label: "Hours", value: "24 hours" }] },
  "handle:@ops_lead": { name: "Ops lead rota", summary: "This week: Sam Okafor.", avatar: avatar("#6a5aa8", "OL") },
  "cve:CVE-2026-0001": { title: "Heap overflow in the badge reader firmware", severity: "critical", score: 9.8, summary: "A made-up advisory for this example." },
  "ip:192.0.2.44": { owner: "Example Hosting Ltd", asn: "AS64500", fields: [{ label: "First seen", value: "8 Nov 2026" }] },
  "coordinate:57.0412,-3.6127": { name: "North weather mast", kind: "Weather station", address: "Cairn ridge, Highland", elevation: 812, timezone: "Europe/London" },
  "isbn:9780306406157": { title: "Signal processing for field sensors", authors: ["A. Example"], publisher: "Harbour Press", year: 2019, pages: 412, cover },
};

export default function Demo({ ui }: { ui: typeof UI }) {
  const { TextDetails } = ui;
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => box.current?.querySelector("tc-text-details")?.openCard(0), 900);
    return () => clearTimeout(t);
  }, [run]);
  // A fresh directory per run, so Reset shows loading and the failure again
  const resolve = useMemo(() => {
    let failed = false;
    void run;
    return (kind: TextDetailsKind, value: string, signal: AbortSignal) =>
      new Promise<TextDetailsInfo | null>((done, fail) => {
        const t = setTimeout(() => {
          if (kind === "phone" && value === "5550104477" && !failed) {
            failed = true;
            fail(new Error("The directory didn't answer"));
            return;
          }
          done(DIRECTORY[`${kind}:${value}`] ?? null);
        }, 600);
        signal.addEventListener("abort", () => clearTimeout(t));
      });
  }, [run]);

  return (
    <div ref={box} style={{ width: "100%", maxWidth: 600, display: "grid", gap: 10, paddingTop: 48 }}>
      <TextDetails
        key={run}
        text={TEXT}
        date="2026-11-08"
        resolve={resolve}
        embed="off"
        onCopy={(text) => setLog(`Copied ${text}`)}
        onOpenLink={(d) => {
          setLog(`Would open ${d.url}`);
          return false;
        }}
      />
      <p style={{ ...caption, margin: 0, textAlign: "center" }}>
        {log || "Hover, focus or right-click anything underlined – times show your own zone"}{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setRun((n) => n + 1);
            setLog("");
          }}
        >
          Reset
        </button>
      </p>
    </div>
  );
}
