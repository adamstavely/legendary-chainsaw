// What the wrapper generators share (scripts/gen-angular.mjs, scripts/gen-react.mjs): the elements as
// custom-elements.json describes them – tag, class, public properties and events, each event's detail type read from
// its @fires line.
import { execSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** Runs the analyzer and reads custom-elements.json */
export function readManifest() {
  execSync("npx cem analyze --config custom-elements-manifest.config.mjs", { stdio: "ignore" });
  return JSON.parse(readFileSync("custom-elements.json", "utf8"));
}

export const camel = (s) => s.replace(/-([a-z\d])/g, (_, c) => c.toUpperCase());
/** tc-value-change → TcValueChange */
export const pascal = (s) => s.replace(/(^|-)([a-z\d])/g, (_, __, c) => c.toUpperCase());

/** A property name that's a valid identifier as it stands */
export const ident = (s) => /^[A-Za-z_$][\w$]*$/.test(s);

/** The names a module declares and exports as types */
const declaredTypes = (src) => [...src.matchAll(/^export (?:type|interface|class) (\w+)/gm)].map((m) => m[1]);

/** The names a module exports as types – its own, and those it passes on (`export type { A, B as C } from …`) –
 *  event detail types are imported when the module exports them */
export const exportedTypes = (path) => {
  const src = readFileSync(path, "utf8");
  const passed = [...src.matchAll(/^export type \{([^}]*)\} from /gm)].flatMap((m) => m[1].split(",").map((n) => n.trim().split(/\s+as\s+/).pop()).filter(Boolean));
  return new Set([...declaredTypes(src), ...passed]);
};

/** Where each exported type is declared, across src/elements (the wrappers aside): name → module path, for the names
 *  exactly one module declares */
function typeIndex() {
  const where = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "react") walk(path);
      } else if (entry.name.endsWith(".ts") && !/ \d+\.ts$/.test(entry.name)) {
        // The package's index and React barrel only pass names on
        if (dir === "src/elements" && ["index.ts", "react.ts"].includes(entry.name)) continue;
        for (const name of declaredTypes(readFileSync(path, "utf8"))) where.set(name, where.has(name) ? null : path);
      }
    }
  };
  walk("src/elements");
  return new Map([...where].filter(([, path]) => path));
}

const BUILTIN = new Set(["string", "number", "boolean", "null", "undefined", "unknown", "Date", "File", "Blob", "AbortSignal", "Element", "HTMLElement", "Record", "Promise"]);
const fieldOf = (decl, name) => decl.members?.find((f) => f.kind === "field" && f.name === name && !f.static && !f.privacy);

/** A type written in a description, when every name in it is known: a builtin, a string literal or an exported type */
function knownType(text, types) {
  const t = text.trim();
  if (!t || !/^[\w\s|&<>[\]"'.,:{}()-]+$/.test(t)) return null;
  const names = [...t.replace(/"[^"]*"|'[^']*'/g, "").matchAll(/[A-Za-z_]\w*/g)].map((m) => m[0]);
  return names.every((n) => BUILTIN.has(n) || types.has(n)) ? { type: t, imports: names.filter((n) => types.has(n)) } : null;
}

/** The first { … } in a description as a type: each key typed as written, else as the element's property of that
 *  name, else unknown */
function inlineObject(desc, decl, types, cls) {
  const start = desc.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let end = -1;
  for (let i = start; i < desc.length; i++) {
    if (desc[i] === "{") depth++;
    else if (desc[i] === "}" && --depth === 0) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;
  const body = desc.slice(start + 1, end).trim();
  if (!body) return { type: "Record<string, never>", imports: [] };
  const parts = [];
  let buf = "";
  depth = 0;
  for (const ch of body) {
    if ("{[<(".includes(ch)) depth++;
    if ("}]>)".includes(ch)) depth--;
    if ((ch === "," || ch === ";") && depth === 0) {
      parts.push(buf);
      buf = "";
    } else buf += ch;
  }
  parts.push(buf);
  const imports = [];
  const keys = [];
  // Fields split on commas or semicolons ("{ model: string; choice: ChatModel }"), a trailing one allowed
  for (const part of parts.filter((p, i) => i < parts.length - 1 || p.trim())) {
    const m = /^\s*(\w+)(\??)\s*(?::\s*(.+))?$/s.exec(part);
    if (!m) return null;
    const [, key, opt, written] = m;
    const known = written ? knownType(written, types) : null;
    if (known) {
      imports.push(...known.imports);
      keys.push(`${key}${opt}: ${known.type}`);
    } else if (fieldOf(decl, key)) keys.push(`${key}${opt}: ${cls}["${key}"]`);
    else keys.push(`${key}${opt}: unknown`);
  }
  return { type: `{ ${keys.join("; ")} }`, imports };
}

/** An event's detail type, from its description, where `types` are the names the element's module exports and
 *  `wider` other modules' types, which count only where they're written as a type – after a colon or in backticks –
 *  since a capitalised word in a sentence ("Mark all seen") may happen to name one.
 *  The description: a type the module exports, named anywhere in it ("({ open }:
 *  OpenChange)", "detail is the DocComment"); else the first inline { … }; "detail null" is null; else, for
 *  tc-x-change, { x } typed as the element's property x; else unknown */
export function detailType(event, decl, types, cls, wider = new Set()) {
  const desc = event.description ?? "";
  const all = wider.size ? new Set([...types, ...wider]) : types;
  // A union of named types after "detail:", null allowed – "(detail: IconRailAction | ChangeAction)", "(detail: ContextBlock | null)"
  const union = /\bdetail:\s*([A-Z]\w*(?:\s*\|\s*(?:[A-Z]\w*|null|undefined))+)/.exec(desc)?.[1].split("|").map((t) => t.trim());
  const unionNames = union?.filter((t) => t !== "null" && t !== "undefined");
  if (unionNames?.every((t) => all.has(t))) return { type: union.join(" | "), imports: unionNames };
  // A type named outside any { … } is the detail's own; one inside is a field's ("{ steps: AgentPlanStep[] }")
  const outside = desc.replace(/\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, " ");
  const named = [...outside.matchAll(/\b([A-Z]\w+)\b/g)].map((m) => m[1]).find((t) => types.has(t) && t !== cls);
  if (named) return { type: named, imports: [named] };
  const written = [...outside.matchAll(/(?::\s*|`)([A-Z]\w+)\b/g)].map((m) => m[1]).find((t) => wider.has(t) && t !== cls);
  if (written) return { type: written, imports: [written] };
  const empty = /detail[`\s:]+(null|undefined)\b/i.exec(desc);
  if (empty) return { type: empty[1], imports: [] };
  const inline = inlineObject(desc, decl, all, cls);
  if (inline) return inline;
  const m = /^tc-(.+)-change$/.exec(event.name);
  const field = m && camel(m[1]);
  if (field && fieldOf(decl, field)) return { type: `{ ${field}: ${cls}["${field}"] }`, imports: [] };
  return { type: "unknown", imports: [] };
}


/**
 * Every public element, sorted by module slug: { slug, path, tag, cls, name, description, decl, inputs, events, imports,
 * sources }. `events` are { event, type, imports, description }; `imports` is the class and every type the event
 * details name. Detail types are the ones the element's module exports, or with `anywhere`, also a type declared in
 * exactly one module under src/elements; `sources` says where each imported type comes from (name → module path).
 */
export function elementsOf(manifest, { anywhere = false } = {}) {
  const index = anywhere ? typeIndex() : new Map();
  const elements = [];
  for (const mod of manifest.modules) {
    // The look provider is the one public element that lives in internal/; it's published as trenchcoat/look-provider
    const provider = mod.path === "src/elements/internal/look.ts";
    // iCloud copies ("generated-ui 2.ts") aren't elements of their own
    if (/ \d+\.ts$/.test(mod.path)) continue;
    if (!mod.path.startsWith("src/elements/") || (mod.path.includes("/internal/") && !provider) || mod.path.includes("/react/")) continue;
    for (const decl of mod.declarations ?? []) {
      if (!decl.tagName || !decl.customElement) continue;
      const slug = provider ? "look-provider" : mod.path.slice("src/elements/".length, -3);
      const cls = decl.name;
      const own = exportedTypes(mod.path);
      const types = own;
      const wider = new Set([...index.keys()].filter((t) => !own.has(t)));
      const seen = new Set();
      const inputs = (decl.members ?? [])
        .filter((f) => f.kind === "field" && !f.static && !f.privacy && !f.readonly && ident(f.name) && !f.name.startsWith("_"))
        .filter((f) => !seen.has(f.name) && seen.add(f.name));
      const imports = new Set([cls]);
      const events = (decl.events ?? [])
        .filter((e) => e.name)
        .map((e) => {
          const d = detailType(e, decl, types, cls, wider);
          d.imports.forEach((t) => imports.add(t));
          return { event: e.name, type: d.type, imports: d.imports, description: e.description };
        });
      const sources = Object.fromEntries([...imports].map((t) => [t, own.has(t) || t === cls ? mod.path : index.get(t)]));
      elements.push({ slug, path: mod.path, tag: decl.tagName, cls, name: cls.replace(/^Tc/, ""), description: decl.description ?? decl.summary ?? "", decl, inputs, events, imports: [...imports], sources });
    }
  }
  return elements.sort((a, b) => a.slug.localeCompare(b.slug));
}

/** A JSDoc comment for generated code */
export const doc = (text, indent = "  ") => {
  const t = (text ?? "").replace(/\*\//g, "*\\/").trim();
  if (!t) return "";
  const lines = t.split("\n").map((l) => l.trim());
  return lines.length === 1 ? `${indent}/** ${lines[0]} */\n` : `${indent}/**\n${lines.map((l) => `${indent} * ${l}`).join("\n")}\n${indent} */\n`;
};
