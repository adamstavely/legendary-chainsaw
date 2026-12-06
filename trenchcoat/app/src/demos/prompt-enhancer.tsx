import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { EnhancerFn } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's grants officer types a rough request for the assistant. Enhance rewrites it with the audience,
   the scope and a format; Use this takes the rewrite, Edit puts it in the field, Keep mine drops it. */

const DRAFT = "summarise the coastal grant applications";
const REWRITE =
  "Summarise the 2026 coastal-resilience grant applications for the review panel: one paragraph per application with its aim, budget and main risk, then a table ranking them by fit with the call.";
const REASONS = ["Named the audience – the review panel", "Narrowed it to the 2026 coastal-resilience call", "Asked for a format: a paragraph each, then a ranking table"];

/** A stand-in for a model call: the same rewrite every time, after a short wait */
const enhance: EnhancerFn = (draft, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => resolve({ suggestion: draft.trim() === DRAFT ? REWRITE : `${draft.trim()} – for the review panel, as a short list with one line per point.`, reasons: draft.trim() === DRAFT ? REASONS : ["Named the audience", "Asked for a format"] }), 900);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Stopped", "AbortError"));
    });
  });

export default function Demo({ ui }: { ui: typeof UI }) {
  const { PromptEnhancer } = ui;
  const [key, setKey] = useState(0);
  const [used, setUsed] = useState<string | null>(null);
  // The opening suggestion, so the card starts with something to review; cleared once it's used or dropped
  const [offer, setOffer] = useState<string | undefined>(REWRITE);
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 10 }}>
      <PromptEnhancer
        key={key}
        title="Ask the assistant"
        description="Grant review · Coastal resilience 2026"
        defaultValue={DRAFT}
        suggestion={offer}
        reasons={offer ? REASONS : undefined}
        enhance={enhance}
        onUse={(text) => {
          setOffer(undefined);
          setUsed(text);
        }}
        onDismiss={() => setOffer(undefined)}
        onValueChange={() => setOffer(undefined)}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {used ? `Sent to the composer: “${used.slice(0, 60)}…” ` : "Use this, Edit or Keep mine – or change the draft and press Enhance (⌘E). "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setUsed(null);
            setOffer(undefined);
            setKey((k) => k + 1);
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
