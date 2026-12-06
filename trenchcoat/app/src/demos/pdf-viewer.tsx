import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { PdfHighlight, PdfPage } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* The Fernhill Institute's annual report, made up for the demo: a cover and a chart page drawn here as SVG,
   800 × 1035 px a page – the passage boxes are in those pixels – and two text pages */

const W = 800;
const H = 1035;
const ink = "#1d1d1f";
const soft = "#6b6b70";
type Text = { x: number; y: number; s: number; t: string; c?: string; b?: boolean; end?: boolean };

function svgPage(texts: Text[], extra = "") {
  const t = texts
    .map((x) => `<text x="${x.x}" y="${x.y}" font-size="${x.s}" fill="${x.c ?? ink}"${x.end ? ' text-anchor="end"' : ""}${x.b ? ' font-weight="600"' : ""}>${x.t}</text>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${extra}${t}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COVER = svgPage(
  [
    { x: 64, y: 120, s: 14, t: "THE FERNHILL INSTITUTE", c: soft },
    { x: 64, y: 420, s: 48, t: "Annual Report", b: true },
    { x: 64, y: 476, s: 48, t: "2025", b: true, c: "#2f6f5e" },
    { x: 64, y: 540, s: 18, t: "Research in coastal ecology and climate resilience", c: soft },
    { x: 64, y: 960, s: 12, t: "Fernhill Institute · Registered charity 1 204 118", c: soft },
  ],
  `<rect x="0" y="0" width="${W}" height="12" fill="#2f6f5e"/><circle cx="640" cy="760" r="150" fill="#e6f0ec"/><circle cx="700" cy="680" r="70" fill="#cfe3db"/>`,
);

// Page 3: funding by source, as bars – the cited passage is the grants bar and its figure
const bars = [
  { label: "Public research grants", v: 6.8, y: 300 },
  { label: "Foundations", v: 3.1, y: 380 },
  { label: "Industry partners", v: 1.9, y: 460 },
  { label: "Individual donors", v: 0.9, y: 540 },
];
const scale = 60;
const CHART = svgPage(
  [
    { x: 64, y: 92, s: 22, t: "Where our funding came from", b: true },
    { x: 64, y: 124, s: 14, t: "Income by source, 2025, £ million", c: soft },
    ...bars.flatMap((b) => [
      { x: 64, y: b.y - 12, s: 14, t: b.label },
      { x: 84 + b.v * scale, y: b.y + 24, s: 15, t: `£${b.v.toFixed(1)}m`, b: true },
    ]),
    { x: 64, y: 700, s: 14, t: "Total income £12.7m, up 9% on 2024.", c: soft },
    { x: 64, y: 960, s: 12, t: "Fernhill Institute · Annual Report 2025 · 3", c: soft },
  ],
  bars.map((b, i) => `<rect x="64" y="${b.y}" width="${b.v * scale}" height="32" rx="3" fill="${i === 0 ? "#2f6f5e" : "#9cc3b5"}"/>`).join(""),
);

const PAGES: PdfPage[] = [
  { src: COVER, width: W, height: H, alt: "Cover: The Fernhill Institute, Annual Report 2025" },
  {
    width: W,
    height: H,
    text: `Director's review

2025 was the year our long-term monitoring paid off. Twelve years of tidal survey data from the Solway estuary let us show, for the first time, how salt-marsh cover responds to storm frequency rather than to average sea level.

Across our three field stations, restored salt marsh stored 41% more carbon per hectare than the unrestored sites we compared it with. That finding now shapes the restoration guidance we give to two regional councils.

We grew the team to 64 researchers and opened a shared laboratory with the university's marine faculty. None of it would be possible without the people and organisations who fund us; page 3 sets out where that money comes from.`,
  },
  { src: CHART, width: W, height: H, alt: "Page 3: bar chart of income by source in 2025 – grants £6.8m, foundations £3.1m, industry £1.9m, donors £0.9m" },
  {
    width: W,
    height: H,
    text: `Looking ahead

Our priority for 2026 is the Coastal Futures programme: a five-year study of how managed realignment changes flood risk for the communities behind the sea wall.

We will publish every dataset from the programme under an open licence within six months of collection, so councils and other researchers can use it while the study is still running.

Spending on research rose to 87p of every pound we received, and we aim to hold it above 85p while the programme grows.`,
  },
];

const HIGHLIGHTS: PdfHighlight[] = [
  { id: "carbon", page: 2, label: "Carbon storage", quote: "restored salt marsh stored 41% more carbon per hectare than the unrestored sites", tone: "success" },
  { id: "grants", page: 3, label: "Grant income", rects: [{ x: 56, y: 270, w: 520, h: 92 }], quote: "Public research grants £6.8m" },
  { id: "spend", page: 4, label: "Research spending", quote: "Spending on research rose to 87p of every pound we received", tone: "info" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { PdfViewer } = ui;
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<string | null>(null);
  const [scroll, setScroll] = useState(false);
  const picked = HIGHLIGHTS.find((h) => h.id === active);

  return (
    <div style={{ width: "100%", maxWidth: 900, display: "grid", gap: 10 }}>
      <PdfViewer
        title="Annual Report 2025"
        source="fernhill-annual-report-2025.pdf"
        pages={PAGES}
        highlights={HIGHLIGHTS}
        page={page}
        onPageChange={setPage}
        activeHighlight={active}
        onActiveHighlightChange={setActive}
        mode={scroll ? "scroll" : "page"}
      />
      <div style={{ ...caption, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span>{picked ? `Cited: ${picked.label}, page ${picked.page}` : "Pick a passage to jump to it · Page Up / Page Down turn pages · + / − zoom"}</span>
        <button type="button" onClick={() => setScroll((s) => !s)} style={textButton}>
          {scroll ? "One page at a time" : "Scroll every page"}
        </button>
      </div>
    </div>
  );
}
