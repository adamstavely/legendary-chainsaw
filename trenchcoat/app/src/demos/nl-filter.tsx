import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { NlFilterField, NlFilterItem, NlFilterParser } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's grants office filters this year's applications by describing them. A small keyword reader
   stands in for a model: it finds a status, a programme, an amount, a time window and leaves the rest as text. */

const FIELDS: NlFilterField[] = [
  {
    id: "status",
    label: "Status",
    type: "enum",
    options: [
      { value: "open", label: "Open" },
      { value: "review", label: "In review" },
      { value: "funded", label: "Funded" },
      { value: "declined", label: "Declined" },
    ],
  },
  {
    id: "programme",
    label: "Programme",
    type: "enum",
    options: [
      { value: "coastal", label: "Coastal resilience" },
      { value: "soil", label: "Soil health" },
      { value: "heat", label: "Urban heat" },
    ],
  },
  { id: "amount", label: "Amount", type: "number", prefix: "$" },
  { id: "updated", label: "Updated", type: "date" },
  { id: "lead", label: "Lead researcher", type: "text" },
];

const START: NlFilterItem[] = [
  { id: "s1", field: "status", op: "is", value: "open" },
  { id: "s2", field: "programme", op: "is", value: "coastal" },
  { id: "s3", field: "amount", op: "gt", value: 50000 },
  { id: "s4", field: "updated", op: "in-last", value: 30 },
  { id: "s5", field: "", op: "contains", value: "dunes" },
];
const START_WORDS = "open coastal grants over $50,000 updated in the last 30 days about dunes";

const STATUS: Record<string, string> = { open: "open", review: "review", "in review": "review", funded: "funded", declined: "declined" };
const PROGRAMME: Record<string, string> = { coastal: "coastal", soil: "soil", heat: "heat", urban: "heat" };
const FILLER = new Set(["grants", "grant", "applications", "application", "about", "with", "and", "the", "for", "updated", "in", "last", "days", "over", "under", "above", "below", "than", "more", "less", "on", "of", "a"]);

let made = 0;

/** A stand-in for a model call: reads a few patterns out of the words, after a short wait */
const parse: NlFilterParser = (query, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      const q = query.toLowerCase();
      const out: NlFilterItem[] = [];
      const id = () => `p${++made}`;
      for (const [w, v] of Object.entries(STATUS)) if (new RegExp(`\\b${w}\\b`).test(q) && !out.some((f) => f.field === "status")) out.push({ id: id(), field: "status", op: "is", value: v });
      for (const [w, v] of Object.entries(PROGRAMME)) if (new RegExp(`\\b${w}\\b`).test(q) && !out.some((f) => f.field === "programme")) out.push({ id: id(), field: "programme", op: "is", value: v });
      const amount = /\b(over|above|more than|under|below|less than)\s*\$?([\d,]+)\s*(k)?\b/.exec(q);
      if (amount) out.push({ id: id(), field: "amount", op: /over|above|more/.test(amount[1]) ? "gt" : "lt", value: Number(amount[2].replace(/,/g, "")) * (amount[3] ? 1000 : 1) });
      const days = /\blast\s+(\d+)\s+days?\b/.exec(q);
      if (days) out.push({ id: id(), field: "updated", op: "in-last", value: Number(days[1]) });
      const used = new Set([...Object.keys(STATUS), ...Object.keys(PROGRAMME)]);
      const rest = q
        .replace(/\b(over|above|more than|under|below|less than)\s*\$?[\d,]+\s*k?\b/g, " ")
        .replace(/\blast\s+\d+\s+days?\b/g, " ")
        .split(/[^a-z0-9-]+/)
        .filter((w) => w && !used.has(w) && !FILLER.has(w));
      if (rest.length) out.push({ id: id(), field: "", op: "contains", value: rest.join(" ") });
      resolve(out);
    }, 700);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Stopped", "AbortError"));
    });
  });

export default function Demo({ ui }: { ui: typeof UI }) {
  const { NlFilter } = ui;
  const [key, setKey] = useState(0);
  const [filters, setFilters] = useState<NlFilterItem[]>(START);
  // The words the opening filters came from; once anything changes, the element keeps its own line
  const [words, setWords] = useState<string | undefined>(START_WORDS);
  return (
    <div style={{ width: "100%", maxWidth: 600, display: "grid", gap: 10 }}>
      <NlFilter
        key={key}
        title="Grant applications"
        description="2026 funding round · 40 applications"
        fields={FIELDS}
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setWords(undefined);
        }}
        interpreted={words}
        parse={parse}
        locale="en-US"
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Try “funded soil health grants under $20k”, or open a chip to change it.{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setFilters([]);
            setWords(undefined);
            setKey((k) => k + 1);
          }}
        >
          Start empty
        </button>
      </div>
    </div>
  );
}
