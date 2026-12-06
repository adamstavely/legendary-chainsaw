import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { AnswerSegment } from "../../../src/elements/ai-answer";
import type { AnswerSource, AnswerUnavailable } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

const Tile = ({ bg, ch }: { bg: string; ch: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <rect width="16" height="16" rx="4" fill={bg} />
    <text x="8" y="11.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">{ch}</text>
  </svg>
);

const SOURCES: AnswerSource[] = [
  {
    title: "Remote work policy (2026)",
    name: "Notion",
    href: "https://www.notion.so",
    icon: <Tile bg="#111" ch="N" />,
    snippet: "Employees may work from another country for up to 30 working days per calendar year, with manager approval.",
  },
  {
    title: "Re: Working from Lisbon in December",
    name: "Slack",
    href: "https://slack.com",
    icon: <Tile bg="#4a154b" ch="S" />,
    snippet: "HR here – stays over 30 days need a tax check first, because of permanent-establishment risk.",
  },
  {
    title: "Travel & equipment guidelines",
    name: "Google Drive",
    href: "https://drive.google.com",
    icon: <Tile bg="#1a73e8" ch="D" />,
    snippet: "Company laptops may be taken abroad. VPN must be on at all times outside the office network.",
  },
];

type QA = { question: string; answer: string; followUps: string[] };

const QAS: QA[] = [
  {
    question: "Can I work from abroad for a few weeks?",
    answer:
      "Yes – you can work from another country for **up to 30 working days a year**, as long as your manager approves it [1].\n\nA few things to sort out first:\n- Stays longer than 30 days need a **tax check with HR** before you go [2]\n- You can bring your company laptop, but keep the VPN on the whole time [3]\n- Tell your team which time zone you'll be in\n\nIf you're planning more than a month, start the HR check early – it usually takes about two weeks [2].",
    followUps: ["How do I request manager approval?", "Which countries need a tax check?", "Can I use my own laptop instead?"],
  },
  {
    question: "How do I request manager approval?",
    answer:
      "Send your manager a short request in the **#time-off** workflow with the dates and the country [1]. Approval usually comes within two working days.\n\nIf the stay is longer than 30 days, attach the HR tax check to the same request [2].",
    followUps: ["Which countries need a tax check?", "Can I use my own laptop instead?"],
  },
];

/* Passage mode: sources that quote the passage the answer relies on, the documents behind them, and the answer as
   sentences naming the sources they cite – a chip unfolds its passage, View in document opens the whole text */
const PASSAGE_SOURCES: AnswerSource[] = [
  {
    id: "edge",
    title: "Why edge caching cut our p95 latency in half",
    name: "Example Eng",
    href: "https://engineering.example.com/edge-caching",
    date: "Sep 12, 2026",
    quote: "After moving product pages behind the edge cache, p95 latency dropped from 410 ms to 190 ms for visitors outside North America.",
    highlight: ["p95 latency dropped from 410 ms to 190 ms"],
  },
  {
    id: "notes",
    title: "Latency budget – Q3 review",
    name: "Latency Notes",
    href: "https://notes.example.com/latency-q3",
    date: "Oct 2, 2026",
    quote: "Most of the remaining time is spent on the database round trip: 120 ms on average for a cart page, mostly from three sequential queries.",
    highlight: ["database round trip", "three sequential queries"],
  },
  {
    id: "docs",
    title: "Stale-while-revalidate – caching guide",
    name: "Example Docs",
    href: "https://docs.example.dev/caching/swr",
    date: "Jun 4, 2026",
    quote: "With stale-while-revalidate, the cached page is served immediately while a fresh copy is fetched in the background, so users rarely wait on the origin.",
  },
];
const PASSAGE_DOCUMENTS: Record<string, string> = {
  edge: [
    "Why edge caching cut our p95 latency in half",
    "Product pages used to be rendered at the origin for every visitor. For anyone far from our two regions that meant a long round trip before the first byte.",
    "In March we moved product pages behind the edge cache, with a five-minute lifetime and purge-on-publish. After moving product pages behind the edge cache, p95 latency dropped from 410 ms to 190 ms for visitors outside North America. Visitors close to the origin saw a smaller change, from 160 ms to 140 ms.",
    "The cache hit rate settled at 93% after a week. Misses are mostly long-tail products that are rarely viewed.",
  ].join("\n\n"),
  notes: [
    "Latency budget – Q3 review",
    "The page budget is 250 ms at p95. Edge caching took most product pages under it; cart and checkout are still over.",
    "Most of the remaining time is spent on the database round trip: 120 ms on average for a cart page, mostly from three sequential queries. Each waits for the one before, although only the last needs the others' results.",
  ].join("\n\n"),
  docs: [
    "Stale-while-revalidate – caching guide",
    "With stale-while-revalidate, the cached page is served immediately while a fresh copy is fetched in the background, so users rarely wait on the origin. Set the window to how stale a page may be: minutes for product pages, never for prices at checkout.",
  ].join("\n\n"),
};
const PASSAGE_SEGMENTS: AnswerSegment[] = [
  { text: "The biggest win so far came from the edge cache, which roughly halved p95 latency for visitors outside North America.", cite: ["edge"] },
  { text: " Most of what's left is the database: a cart page spends about 120 ms on three queries that run one after another.", cite: ["notes"] },
  { text: "Two changes would close most of the gap.", paragraph: true },
  { text: " First, run the cart queries in parallel or fold them into one.", cite: ["notes"] },
  { text: " Second, serve cached pages with stale-while-revalidate so users rarely wait on the origin at all.", cite: ["docs", "edge"] },
];

/** Feeds the answer in a few words at a time, like a model streaming its reply */
function useStream(text: string) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    const words = text.match(/\S+\s*/g) ?? [];
    let i = 0;
    // wait for the sources to pop in before the first chunk
    let id = 0;
    const start = window.setTimeout(() => {
      id = window.setInterval(() => {
        i = Math.min(words.length, i + 3 + Math.floor(Math.random() * 4));
        setShown(words.slice(0, i).join(""));
        if (i >= words.length) window.clearInterval(id);
      }, 160);
    }, 900);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, [text]);
  return { shown, streaming: shown.length < text.length };
}

/** What the demo shows: the normal stream, an answer cut off by the network, the rest of it, a busy model, or passages */
type Mode = "live" | "interrupted" | "continued" | "unavailable" | "passages";

export default function Demo({ ui }: { ui: typeof UI }) {
  const { AIAnswer } = ui;
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<Mode>("live");
  const [busy, setBusy] = useState<AnswerUnavailable | null>(null);
  const qa = QAS[index];
  const { shown, streaming } = useStream(qa.answer);
  // An answer cut off a little past halfway, at a word
  const cut = qa.answer.slice(0, qa.answer.lastIndexOf(" ", Math.floor(qa.answer.length * 0.55)));
  const answer = mode === "interrupted" ? cut : mode === "continued" ? qa.answer : mode === "unavailable" ? "" : shown;
  const restart = () => {
    setMode("live");
    setBusy(null);
    setNote("");
  };

  if (mode === "passages")
    return (
      <div style={{ width: "100%", maxWidth: 600, display: "grid", gap: 8 }}>
        <AIAnswer
          question="Where is our page latency going?"
          sources={PASSAGE_SOURCES}
          segments={PASSAGE_SEGMENTS}
          answer=""
          documents={PASSAGE_DOCUMENTS}
          pagesRead={14}
          onFeedback={(v, reason) => setNote(v === "up" ? "Thanks for the feedback." : `Feedback: ${reason ?? "thumbs down"}`)}
        />
        <div style={{ ...caption, textAlign: "center", minHeight: 16 }}>
          Click a citation to unfold its passage ·{" "}
          <button type="button" style={textButton} onClick={restart}>
            Back to the streamed answer
          </button>
        </div>
      </div>
    );

  return (
    <div style={{ width: "100%", maxWidth: 600, display: "grid", gap: 8 }}>
      <AIAnswer
        question={qa.question}
        sources={SOURCES}
        answer={answer}
        streaming={mode === "live" && streaming}
        interrupted={mode === "interrupted" ? { reason: "network" } : null}
        unavailable={mode === "unavailable" ? busy : null}
        onContinue={() => setMode("continued")}
        onRetry={(r) => {
          restart();
          if (r.model && r.model !== busy?.model) setNote(`Answering with ${r.model}.`);
        }}
        followUps={qa.followUps}
        onFollowUp={(q) => {
          const next = QAS.findIndex((x) => x.question === q);
          setIndex(next >= 0 ? next : 0);
          setNote(next >= 0 ? "" : `“${q}” – this demo loops back to the first answer.`);
        }}
        onFeedback={(v, reason) => setNote(v === "up" ? "Thanks for the feedback." : `Feedback: ${reason ?? "thumbs down"}`)}
        onCopy={() => setNote("Copied with sources.")}
      />
      <div style={{ ...caption, textAlign: "center", minHeight: 16 }}>
        {note ? <>{note} · </> : null}
        <button type="button" style={textButton} onClick={() => setMode("interrupted")}>
          Cut it off
        </button>{" "}
        ·{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setBusy({ model: "Atlas", reason: "busy", retryAt: Date.now() + 42_000, fallback: "Nova" });
            setMode("unavailable");
          }}
        >
          Make the model busy
        </button>{" "}
        ·{" "}
        <button type="button" style={textButton} onClick={() => setMode("passages")}>
          Show passages
        </button>
      </div>
    </div>
  );
}
