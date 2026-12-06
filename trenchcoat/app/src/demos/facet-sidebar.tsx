import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { Facet, FacetValues } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* The filters beside a fictional research archive's results: what kind of thing, which programme, the year range and
   a date, and 400 station tags – "Show 395 more" draws only the tags near the viewport. Two filters start on. It sits
   in a form (`name`), so the caption shows the value a page would put in its URL and what the form would submit. */

const FACETS: Facet[] = [
  { id: "kind", label: "Kind", type: "checkbox", options: [{ value: "doc", label: "Documents", count: 128 }, { value: "note", label: "Lab notes", count: 64 }, { value: "person", label: "People", count: 12 }, { value: "email", label: "Emails", count: 41 }, { value: "data", label: "Datasets", count: 9 }, { value: "image", label: "Images", count: 0 }] },
  {
    id: "programme",
    label: "Programme",
    type: "checkbox",
    options: ["Coral resilience", "Kelp forests", "Seagrass carbon", "Plankton survey", "Mangrove recovery", "Deep-sea sensors", "Microplastics", "Tidal energy", "Fisheries data"].map((label, i) => ({ value: label.toLowerCase().replace(/\W+/g, "-"), label, count: [52, 31, 18, 22, 9, 6, 14, 0, 11][i] })),
  },
  { id: "station", label: "Station", type: "checkbox", chipPrefix: "Station ", options: Array.from({ length: 400 }, (_, i) => ({ value: `st-${i + 1}`, label: `ST-${String(i + 1).padStart(3, "0")}`, count: (i * 37) % 23 })) },
  { id: "access", label: "Access", type: "radio", options: [{ value: "open", label: "Open", count: 190 }, { value: "staff", label: "Staff only", count: 64 }] },
  { id: "pages", label: "Length", type: "range", min: 1, max: 200, unit: "pages" },
  { id: "updated", label: "Updated", type: "date" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { FacetSidebar } = ui;
  const [value, setValue] = useState<FacetValues>({ kind: ["doc", "note"], pages: [5, 80] });
  const [submitted, setSubmitted] = useState("");
  return (
    <form
      style={{ width: "100%", maxWidth: 300, display: "grid", gap: 10 }}
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(new URLSearchParams(new FormData(e.currentTarget) as unknown as Record<string, string>).toString());
      }}
    >
      <FacetSidebar facets={FACETS} value={value} onValueChange={setValue} name="f" hints />
      <div style={{ ...caption, textAlign: "center", wordBreak: "break-all" }}>
        {submitted ? decodeURIComponent(submitted) : JSON.stringify(value)}{" "}
        <button type="submit" style={textButton}>
          Submit the form
        </button>
      </div>
    </form>
  );
}
