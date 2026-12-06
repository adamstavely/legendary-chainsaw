import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { ArenaVote } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

const PROMPT = "Explain retrieval-augmented generation to a product manager in under 80 words.";
const A = {
  model: "Atlas",
  meta: "1.4s · 74 tokens",
  text: "**Retrieval-augmented generation** lets the model look things up before it answers.\n\nWhen a question comes in, we search your own documents, hand the best passages to the model, and it writes the answer from them. You get:\n- Answers grounded in your data, with sources\n- No retraining when the docs change\n- Fewer made-up facts",
};
const B = {
  model: "Nova",
  meta: "2.1s · 68 tokens",
  text: "Think of it as an open-book exam. Instead of answering from memory, the model first pulls the most relevant pages from your knowledge base, then writes its answer using them.\n\nFor a PM, that means fresher answers, citations you can check, and no fine-tuning project every time the help center changes.",
};

const C = {
  model: "Lumen",
  meta: "0.9s · 61 tokens",
  text: "The model checks a library before it answers. We index the audit team's documents; each question pulls the closest passages, and the model answers from those, citing them.\n\nWhy it matters: answers stay current as documents change, and reviewers can check every claim.",
};
const D = {
  model: "Quill",
  meta: "1.7s · 79 tokens",
  text: "RAG = search + write. Search your documents for the passages that match the question, then have the model write the answer from them.\n- Up to date without retraining\n- Sources you can show\n- Less guessing",
};
const E = {
  model: "Sable",
  meta: "1.2s · 70 tokens",
  text: "Before answering, the model searches your documents and reads the best matches. It then answers **from those passages**, so it can point to where each claim came from.\n\nNo retraining when the documents change – just re-index.",
};
const F = {
  model: "Tern",
  meta: "2.4s · 77 tokens",
  text: "A librarian and a writer working together: the librarian finds the relevant pages, the writer answers from them.\n- Current answers\n- Checkable sources\n- No model retraining",
};
const SPEEDS = [3, 2, 4, 2, 3, 2];
const SETS = [[A, B], [A, B, C, D], [A, B, C, D, E, F]];

/** Streams the answers together, a few words per tick, at slightly different speeds – then stops */
function useRace(run: number, texts: string[]) {
  const [shown, setShown] = useState<number[]>(texts.map(() => 0));
  const words = texts.map((t) => t.match(/\S+\s*/g) ?? []);
  useEffect(() => {
    const at = texts.map(() => 0);
    setShown([...at]);
    const id = window.setInterval(() => {
      words.forEach((w, i) => (at[i] = Math.min(w.length, at[i] + SPEEDS[i])));
      setShown([...at]);
      if (words.every((w, i) => at[i] >= w.length)) window.clearInterval(id);
    }, 120);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the script is fixed; a new run restarts it
  }, [run, texts.length]);
  return words.map((w, i) => ({ text: w.slice(0, shown[i] ?? 0).join(""), streaming: (shown[i] ?? 0) < w.length }));
}

export default function Demo({ ui }: { ui: typeof UI }) {
  const { AnswerArena } = ui;
  const [run, setRun] = useState(0);
  const [vote, setVote] = useState<ArenaVote | null>(null);
  const [set, setSet] = useState(0);
  const models = SETS[set];
  const many = models.length > 2;
  const streams = useRace(run, models.map((m) => m.text));
  const winner = vote && vote.winner !== "tie" && vote.winner !== "bad" ? models["abcdef".indexOf(vote.winner)] : undefined;
  const ranking = vote?.ranking?.map((s) => models["abcdef".indexOf(s)]?.model).join(" › ");
  const next = () => {
    setVote(null);
    setRun((r) => r + 1);
  };

  return (
    <div style={{ width: "100%", maxWidth: many ? 1100 : 820, display: "grid", gap: 8 }}>
      <AnswerArena
        prompt={PROMPT}
        blind
        rank={many}
        answers={models.map((m, i) => ({ model: m.model, answer: streams[i]?.text ?? "", streaming: streams[i]?.streaming, meta: m.meta }))}
        value={vote}
        onChange={setVote}
      />
      <div style={{ ...caption, textAlign: "center", minHeight: 18 }}>
        {vote ? (
          <>
            {ranking ? ranking : winner ? `${winner.model} wins` : vote.winner === "bad" ? "All bad" : many ? "All equally good" : "Tie"}
            {vote.reason ? ` · ${vote.reason}` : ""} ·{" "}
            <button type="button" style={textButton} onClick={next}>
              Next matchup
            </button>
          </>
        ) : (
          <>
            Blind mode – the model names show after you vote{many ? ", then rank them all" : ""} ·{" "}
            <button
              type="button"
              style={textButton}
              onClick={() => {
                setSet((n) => (n + 1) % SETS.length);
                next();
              }}
            >
              {set === 0 ? "Compare four models" : set === 1 ? "Compare six models" : "Compare two models"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
