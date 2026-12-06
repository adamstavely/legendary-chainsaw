/*
 * <tc-markdown> in real browsers: blocks and inline runs, streaming (only the tail re-parsed, nothing half-typed
 * shown, the caret), safety (raw HTML stays text, unsafe links and images dropped), links and their event, task
 * lists, tables that scroll, heading offset and breaks, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/markdown";
import { parseMarkdown, type MarkdownLinkClick, type TcMarkdown } from "../../src/elements/markdown";
import { Markdown } from "../../src/elements/react/markdown";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const DOC = `# Import report

The **survey-sites** import *stopped* at row \`1,204\` – ~~a code bug~~ a data problem.

- Read the CSV
- Validate
  - schema
  - widths

1. Quote the notes
2. Re-run

- [x] Found the row
- [ ] Re-ran it

> Not a code change.

| Step | Rows |
|:--|--:|
| Read | 1,204 |
| Load | 0 |

---

\`\`\`py
print("hi")
\`\`\`

See [the runbook](https://example.org/runbook) or [the job](/jobs/42).`;

const make = (content: string, look: "standard" | "clean" = "standard", attrs = "") => {
  const host = document.createElement("div");
  document.body.append(host);
  host.innerHTML = `<tc-markdown look="${look}" ${attrs}></tc-markdown>`;
  const el = host.firstElementChild as TcMarkdown;
  el.content = content;
  return settle(host).then(() => el);
};

describe("tc-markdown", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: renders every block as the real element`, async () => {
      const el = await make(DOC, look);
      expect(el.dataset.ui).toBe("md");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelector("h1")!.textContent).toBe("Import report");
      expect(el.querySelector(".ui-md__strong")!.textContent).toBe("survey-sites");
      expect(el.querySelector("em")!.textContent).toBe("stopped");
      expect(el.querySelector(".ui-md__code-inline")!.textContent).toBe("1,204");
      expect(el.querySelector("del")!.textContent).toBe("a code bug");
      const lists = el.querySelectorAll(":scope .ui-md__body > ul, :scope .ui-md__body > ol");
      expect(lists).toHaveLength(3);
      expect(lists[0].querySelector("ul")!.querySelectorAll("li")).toHaveLength(2);
      expect(lists[1].tagName).toBe("OL");
      expect(el.querySelector("blockquote")!.textContent!.trim()).toBe("Not a code change.");
      expect([...el.querySelectorAll("th")].map((t) => t.textContent!.trim())).toEqual(["Step", "Rows"]);
      expect(el.querySelector("td[data-align='right']")!.textContent!.trim()).toBe("1,204");
      expect(el.querySelector("hr")).not.toBeNull();
      const code = el.querySelector("tc-code-block")!;
      expect(code.language).toBe("py");
      expect(code.code).toBe('print("hi")');
    });
  }

  test("task items: disabled checkboxes named by their state and text", async () => {
    const el = await make("- [x] Found the row\n- [ ] Re-ran it");
    const boxes = [...el.querySelectorAll<HTMLInputElement>(".ui-md__check")];
    expect(boxes.map((b) => b.checked)).toEqual([true, false]);
    expect(boxes.every((b) => b.disabled)).toBe(true);
    const ids = boxes[0].getAttribute("aria-labelledby")!.split(" ");
    expect(ids.map((id) => document.getElementById(id)!.textContent!.trim()).join(" ")).toBe("Done: Found the row");
  });

  test("safety: raw HTML stays text; javascript: links and images are dropped", async () => {
    const el = await make(`<img src=x onerror="window.__pwned=1"> <b>bold</b>\n\n[click](javascript:alert(1)) ![pic](javascript:x)`);
    await settle();
    expect(el.querySelector("b")).toBeNull();
    expect(el.querySelector("img")).toBeNull();
    expect(el.textContent).toContain("<b>bold</b>");
    expect(el.querySelector("a")).toBeNull();
    expect(el.querySelector(".ui-md__unsafe")!.textContent).toBe("click");
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  test("links: external ones open in a new tab and say so; tc-link-click is cancelable", async () => {
    const el = await make(DOC);
    const [ext, local] = [...el.querySelectorAll<HTMLAnchorElement>("a.ui-md__link")];
    expect(ext.target).toBe("_blank");
    expect(ext.rel).toBe("noopener noreferrer");
    expect(ext.textContent).toContain("(opens in a new tab)");
    expect(local.target).toBe("");
    const seen: MarkdownLinkClick[] = [];
    el.addEventListener("tc-link-click", (e) => {
      seen.push((e as CustomEvent<MarkdownLinkClick>).detail);
      e.preventDefault();
    });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    local.dispatchEvent(click);
    expect(seen).toEqual([{ href: "/jobs/42", text: "the job", external: false }]);
    expect(click.defaultPrevented).toBe(true);
  });

  test("streaming: settled blocks are kept, only the tail is parsed, half-typed markers stay text, the caret sits at the end", async () => {
    const el = await make("", "standard", "streaming");
    expect(el.querySelector(".ui-md__caret")).not.toBeNull();
    el.content = "First paragraph.\n\nSecond **bol";
    await settle();
    expect(el.querySelector(".ui-md__strong")).toBeNull();
    expect(el.querySelectorAll(".ui-md__p")[1].textContent).toContain("Second **bol");
    const first = el.querySelector(".ui-md__p")!;
    const firstStart = el.parsedLength;
    el.content += "d** and more";
    await settle();
    // The first paragraph's node is the same one – it wasn't rendered again
    expect(el.querySelector(".ui-md__p")).toBe(first);
    expect(el.parsedLength).toBeLessThan(firstStart + 20);
    expect(el.parsedLength).toBe("Second **bold** and more".length);
    expect(el.querySelectorAll(".ui-md__p")[1].querySelector(".ui-md__strong")!.textContent).toBe("bold");
    // The caret is at the end of the last block, and only once
    expect(el.querySelectorAll(".ui-md__caret")).toHaveLength(1);
    expect(el.querySelectorAll(".ui-md__p")[1].lastElementChild!.classList.contains("ui-md__caret")).toBe(true);
    expect(el.querySelector(".ui-md__body")!.getAttribute("aria-busy")).toBe("true");
    // An open fence streams as code
    el.content += "\n\n```ts\nconst a";
    await settle();
    const code = el.querySelector("tc-code-block")!;
    expect(code.streaming).toBe(true);
    expect(code.code).toBe("const a");
    el.content += " = 1;\n```";
    el.streaming = false;
    await settle();
    expect(el.querySelector("tc-code-block")!.streaming).toBe(false);
    expect(el.querySelector(".ui-md__caret")).toBeNull();
    expect(el.querySelector(".ui-md__body")!.getAttribute("aria-busy")).toBe("false");
  });

  test("parseMarkdown: the parser on its own", () => {
    const blocks = parseMarkdown("# A\n\npara *x*\n\n```\nopen").map((b) => b.block);
    expect(blocks.map((b) => b.t)).toEqual(["h", "p", "code"]);
    expect(blocks[2]).toMatchObject({ open: true, v: "open" });
  });

  test("heading-offset, breaks and renamed labels", async () => {
    const el = await make("# Title\n\nline one\nline two\n\n[x](https://example.org)", "clean", 'heading-offset="2" breaks');
    expect(el.querySelector("h3")!.textContent).toBe("Title");
    expect(el.querySelector(".ui-md__p br")).not.toBeNull();
    el.labels = { newTab: "(new tab)" };
    await settle();
    expect(el.querySelector("a")!.textContent).toContain("(new tab)");
  });

  test("a wide table scrolls in a focusable region; a narrow one doesn't", async () => {
    const wide = `| ${Array.from({ length: 14 }, (_, i) => `Column number ${i}`).join(" | ")} |\n|${" --- |".repeat(14)}\n| ${Array.from({ length: 14 }, () => "value").join(" | ")} |`;
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "320px";
    host.innerHTML = `<tc-markdown></tc-markdown>`;
    const el = host.firstElementChild as TcMarkdown;
    el.content = wide;
    await settle(host);
    const wrap = el.querySelector<HTMLElement>(".ui-md__table-wrap")!;
    await expect.poll(() => wrap.getAttribute("tabindex")).toBe("0");
    expect(wrap.getAttribute("role")).toBe("region");
    expect(wrap.getAttribute("aria-label")).toBe("Table");
    el.content = "| A | B |\n|---|---|\n| 1 | 2 |";
    await settle(host);
    await expect.poll(() => el.querySelector(".ui-md__table-wrap")!.hasAttribute("tabindex")).toBe(false);
  });

  test("empty content renders nothing", async () => {
    const el = await fixture<TcMarkdown>(html`<tc-markdown></tc-markdown>`);
    expect(el.querySelector(".ui-md__body")!.children).toHaveLength(0);
  });

  test("React: content updates in place; onLinkClick returning false stops the browser", async () => {
    const wrap = document.body.appendChild(document.createElement("div"));
    const root = createRoot(wrap);
    const links: string[] = [];
    const render = (content: string) =>
      act(async () =>
        root.render(
          React.createElement(Markdown, {
            content,
            streaming: true,
            onLinkClick: (l) => {
              links.push(l.href);
              return false;
            },
          }),
        ),
      );
    await render("Hello");
    const el = wrap.querySelector<TcMarkdown>("tc-markdown")!;
    await settle(wrap);
    const p = el.querySelector(".ui-md__p")!;
    await render("Hello [docs](/docs)");
    await settle(wrap);
    expect(el.querySelector(".ui-md__p")).toBe(p);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    el.querySelector("a")!.dispatchEvent(click);
    expect(links).toEqual(["/docs"]);
    expect(click.defaultPrevented).toBe(true);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = document.body.appendChild(document.createElement("div"));
      wrap.style.cssText = `color-scheme: ${theme}; background: var(--tc-surface-base); color: var(--tc-text-primary)`;
      wrap.innerHTML = `<tc-markdown look="standard"></tc-markdown><tc-markdown look="clean" streaming></tc-markdown>`;
      wrap.querySelectorAll<TcMarkdown>("tc-markdown").forEach((el) => (el.content = DOC));
      await settle(wrap);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
