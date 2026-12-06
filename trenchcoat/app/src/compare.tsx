// Dev-only page for scripts/compare-lit.mjs (lit-port-plan.md acceptance check 4): every React component that has
// a Lit port, next to the element, with the same props, in both themes. Each side is screenshotted and diffed. With
// ?demo=<slug>[,<slug>…] the page shows each component's gallery demo instead: the React module next to the same demo
// on the React wrappers; &side=react|lit renders one side only.
import { useEffect, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "../../tokens/tokens.css";
import { Button as ReactButton } from "../../src/components/button";
import { Combobox as ReactCombobox } from "../../src/components/combobox";
import { DataTable as ReactDataTable } from "../../src/components/data-table";
import { Button, Combobox, DataTable } from "../../src/elements/react";

const people = [
  { value: "ana", label: "Ana Lima", group: "People", hint: "Design" },
  { value: "ben", label: "Ben Ito", group: "People" },
  { value: "bug", label: "Bug", group: "Labels", color: "#d93d42" },
];
const columns = [
  { key: "name", label: "Company", type: "title" as const },
  { key: "stage", label: "Stage", type: "tag" as const },
  { key: "arr", label: "ARR", type: "number" as const },
];
const rows = [
  { id: "a", name: "Acme", stage: "Lead", arr: 1200 },
  { id: "b", name: "Bolt", stage: "Won", arr: 800 },
];

type Case = { id: string; react: () => React.ReactNode; lit: () => React.ReactNode };
const cases: Case[] = [
  {
    id: "button",
    react: () => (
      <div style={{ display: "flex", gap: 8 }}>
        <ReactButton>Save</ReactButton>
        <ReactButton variant="secondary">Copy</ReactButton>
        <ReactButton variant="ghost" size="sm">Ghost</ReactButton>
        <ReactButton variant="destructive" size="lg">Delete</ReactButton>
      </div>
    ),
    lit: () => (
      <div style={{ display: "flex", gap: 8 }}>
        <Button>Save</Button>
        <Button variant="secondary">Copy</Button>
        <Button variant="ghost" size="sm">Ghost</Button>
        <Button variant="destructive" size="lg">Delete</Button>
      </div>
    ),
  },
  {
    id: "combobox",
    react: () => <ReactCombobox label="Assignees" options={people} defaultValue={["ana", "bug"]} />,
    lit: () => <Combobox label="Assignees" options={people} defaultValue={["ana", "bug"]} />,
  },
  {
    id: "data-table",
    react: () => <ReactDataTable title="Accounts" columns={columns} defaultRows={rows} />,
    lit: () => <DataTable title="Accounts" columns={columns} defaultRows={rows} />,
  },
];

const demos = import.meta.glob<{ default: ComponentType<{ ui: unknown }> }>(["./demos/*.tsx", "./demos/{illustrations,motion}/*.tsx"]);
const reactModules = import.meta.glob(["../../src/components/*.tsx", "../../{illustrations,motion}/*.tsx"]);
/** "<slug>" for a component, "illustrations/<slug>" or "motion/<slug>" for the other libraries */
const reactPath = (id: string) => (id.includes("/") ? `../../${id}.tsx` : `../../src/components/${id}.tsx`);
const params = new URLSearchParams(location.search);
const demoSlugs = params.get("demo")?.split(",").filter(Boolean) ?? [];
/** "react" or "lit": show one side only, so the two versions' stylesheets never share a page */
const only = params.get("side");

/** The demo on the React component and on the wrappers, once both modules have loaded */
function demoCase(slug: string, loaded: Record<string, { Demo: ComponentType<{ ui: unknown }>; react: unknown; lit: unknown }>): Case {
  const m = loaded[slug];
  return {
    id: slug.replace("/", "-"),
    react: () => (m ? <m.Demo ui={m.react} /> : null),
    lit: () => (m ? <m.Demo ui={m.lit} /> : null),
  };
}

function Page() {
  const [loaded, setLoaded] = useState<Parameters<typeof demoCase>[1]>({});
  useEffect(() => {
    void Promise.all(
      demoSlugs.map(async (slug) => {
        const [demo, react, lit] = await Promise.all([
          demos[`./demos/${slug}.tsx`]!(),
          reactModules[reactPath(slug)]!(),
          import("../../src/elements/react"),
        ]);
        return [slug, { Demo: demo.default, react, lit }] as const;
      }),
    ).then((list) => {
      setLoaded(Object.fromEntries(list));
      document.body.dataset.ready = "true";
    });
  }, []);
  const shown = demoSlugs.length ? demoSlugs.map((s) => demoCase(s, loaded)) : cases;
  return (
    <>
      {shown.flatMap((c) =>
        (["light", "dark"] as const).map((theme) => (
          <div key={`${c.id}-${theme}`} className="pair" data-theme={theme} data-tc-theme={theme} id={`${c.id}-${theme}`}>
            <div className="side" data-side="react">{only !== "lit" && c.react()}</div>
            <div className="side" data-side="lit">{only !== "react" && c.lit()}</div>
          </div>
        )),
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
