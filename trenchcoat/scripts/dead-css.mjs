// Dead CSS in the elements (remediation step 2.7): rules whose selectors name a class the element never renders.
//   node scripts/dead-css.mjs            lists them per file; fails when there are any (CI)
//   node scripts/dead-css.mjs --fix      deletes those rules (a rule with several selectors loses only the dead ones)
// A class counts as rendered when it appears in the file outside its CSS string – in a template, a classMap or a
// string the code builds – or in the element's React wrapper (which renders some structure around children).
// Classes built from pieces (`ui-x__${part}`, `ui-x--${n}`) are matched by their prefix, and a shared internal/ template
// that builds `ui-${prefix}__name` counts for each element that imports it. Rules for states a demo doesn't reach
// still count as live: this only finds classes nothing can produce.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "src/elements";
const fix = process.argv.includes("--fix");
let total = 0;

for (const name of readdirSync(DIR).filter((f) => f.endsWith(".ts") && f !== "index.ts" && f !== "react.ts")) {
  const file = join(DIR, name);
  const source = readFileSync(file, "utf8");
  // Every /* css */ template string in the file is CSS; the rest is code
  const cssBlocks = [...source.matchAll(/\/\* css \*\/ `([\s\S]*?)`/g)];
  if (!cssBlocks.length) continue;
  let code = source;
  for (const m of cssBlocks) code = code.replace(m[0], "");
  const wrapper = join(DIR, "react", name);
  if (existsSync(wrapper)) code += readFileSync(wrapper, "utf8");
  // A shared template in internal/ that builds classes from the element's own prefix (`ui-${p}__idle`, as
  // internal/summary-shell does) renders them for every element that imports it: count them under this element's prefix
  const ui = source.match(/static (?:override )?ui = "([a-z0-9-]+)"/)?.[1];
  for (const m of source.matchAll(/from "\.\/internal\/([a-z0-9-]+)"/g)) {
    const helper = join(DIR, "internal", `${m[1]}.ts`);
    if (!existsSync(helper)) continue;
    const text = readFileSync(helper, "utf8");
    if (ui) for (const c of text.matchAll(/ui-\$\{[a-zA-Z]+\}(__[a-z0-9-]+)?/g)) code += ` ui-${ui}${c[1] ?? ""}`;
    // A helper that renders literal classes (internal/answer-mark draws `ui-ans__mark`) renders them for the element
    // too – outside the helper's own CSS, so a rule there doesn't count as a use
    code += ` ${text.replace(/\/\* css \*\/ `[\s\S]*?`/g, "")}`;
  }
  const used = new Set(code.match(/\bui-[a-z0-9-]+(?:__[a-z0-9-]+)?/g) ?? []);
  // Pieces like `ui-x__${…}` or "ui-x__" + … make every class with that prefix possible
  const prefixes = [...code.matchAll(/\b(ui-[a-z0-9_-]+)\$\{|\b(ui-[a-z0-9_-]+)["'`]\s*\+/g)].map((m) => m[1] ?? m[2]);
  const live = (cls) => used.has(cls) || prefixes.some((p) => cls.startsWith(p));
  const dead = (selector) => (selector.match(/\.(ui-[a-z0-9-]+(?:__[a-z0-9-]+)?)/g) ?? []).some((c) => !live(c.slice(1)));

  let out = source;
  const found = [];
  for (const m of cssBlocks) {
    const css = m[1];
    // Walk the rules: a selector list followed by a { … } block without nested braces (at-rule bodies are walked
    // because their inner rules match the same pattern)
    // (a lookbehind for the previous rule's end, so consecutive rules are all visited)
    const next = css.replace(/(?<=^|[;{}])(\s*)([^{}@;]+?)\s*\{([^{}]*)\}/g, (whole, lead, selectors, body) => {
      const list = selectors.split(/,(?![^(]*\))/).map((s) => s.trim());
      const keep = list.filter((s) => !dead(s));
      if (keep.length === list.length) return whole;
      for (const s of list.filter((x) => dead(x))) found.push(s.replace(/\s+/g, " "));
      return keep.length ? `${lead}${keep.join(", ")} {${body}}` : "";
    });
    // At-rules left empty by the deletions go too
    const tidy = next.replace(/@(media|container|supports)[^{]*\{\s*\}/g, "");
    out = out.replace(m[0], `/* css */ \`${tidy}\``);
  }
  if (!found.length) continue;
  total += found.length;
  console.log(`${file}: ${found.length}`);
  for (const s of found) console.log(`  ${s}`);
  if (fix) writeFileSync(file, out);
}
console.log(total ? `${total} dead selector${total === 1 ? "" : "s"}${fix ? " removed" : " – node scripts/dead-css.mjs --fix removes them"}` : "no dead selectors");
if (total && !fix) process.exit(1);
