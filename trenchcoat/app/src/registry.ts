import type { ComponentType } from "react";
import { CATEGORIES, LIBRARY_META, categoryOf, idOf, nameOf, readmeLines, type Layout, type LibraryMeta } from "./catalog";

// Components, illustrations and motion pieces ported to Lit (src/elements/<slug>.ts): their demos get the React wrappers – the same API
const litPorts = new Set(Object.keys(import.meta.glob("../../src/elements/*.ts")).map((p) => p.match(/([^/]+)\.ts$/)![1]).filter((s) => s !== "index" && s !== "react"));
const loadWrappers = () => import("../../src/elements/react");

export type DemoProps = { ui: any };
export { CATEGORIES, LIBRARY_INFO, type Layout, type LibraryInfo } from "./catalog";

export type Entry = {
  /** Route and React key – the bare slug for components, "<library>/<slug>" for the others */
  id: string;
  slug: string;
  library: string;
  name: string;
  description: string;
  category: string;
  layout: Layout;
  /** The source file the stage shows */
  file: string;
  /** Loads the module the demo gets as `ui` */
  load: () => Promise<unknown>;
  Demo?: ComponentType<DemoProps>;
};

type Modules = Record<string, () => Promise<unknown>>;

type Demos = Record<string, { default: ComponentType<DemoProps> }>;

type Library = LibraryMeta & { modules: Modules; demos: Demos };

// import.meta.glob needs literal paths, so each library's modules and demos are spelled out
const CODE: Record<string, { modules: Modules; demos: Demos }> = {
  components: { modules: import.meta.glob("../../src/components/*.tsx"), demos: import.meta.glob<{ default: ComponentType<DemoProps> }>("./demos/*.tsx", { eager: true }) },
  blocks: { modules: import.meta.glob("../../blocks/*.tsx"), demos: import.meta.glob<{ default: ComponentType<DemoProps> }>("./demos/blocks/*.tsx", { eager: true }) },
  illustrations: { modules: import.meta.glob("../../illustrations/*.tsx"), demos: import.meta.glob<{ default: ComponentType<DemoProps> }>("./demos/illustrations/*.tsx", { eager: true }) },
  motion: { modules: import.meta.glob("../../motion/*.tsx"), demos: import.meta.glob<{ default: ComponentType<DemoProps> }>("./demos/motion/*.tsx", { eager: true }) },
};
const LIBRARIES: Library[] = LIBRARY_META.map((meta) => ({ ...meta, ...CODE[meta.key] }));

function build(lib: Library): Entry[] {
  const moduleFor = (file: string) => Object.entries(lib.modules).find(([path]) => path.endsWith(`/${file}.tsx`))?.[1];
  // README lines look like: - **Name** (`name.tsx`) – description
  return readmeLines(lib.readme).map(({ label, file, description }) => {
    const slug = file;
    const ported = lib.key !== "blocks" && litPorts.has(slug);
    const load = ported ? loadWrappers : moduleFor(file);
    if (!load) throw new Error(`${lib.key}: no module for ${file}.tsx`);
    return {
      id: idOf(lib.key, slug),
      slug,
      library: lib.key,
      name: nameOf(label),
      description,
      category: categoryOf(lib, slug),
      layout: lib.layout,
      file: ported ? `elements/${slug}.ts` : `${file}.tsx`,
      load,
      Demo: (lib.key === "components" ? lib.demos[`./demos/${slug}.tsx`] : lib.demos[`./demos/${lib.key}/${slug}.tsx`])?.default,
    };
  });
}

// Same order as the sidebar, so prev/next in the focus view walks it top to bottom
const rank = (e: Entry) => CATEGORIES.indexOf(e.category) >>> 0;
export const ENTRIES = LIBRARIES.flatMap(build).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
