/// <reference types="vitest/config" />
import { defineConfig, transformWithEsbuild, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The four libraries. Components have one source in src/components (both looks, `look` picks one)
export const LIBS = {
  "@components": here("src/components"),
  "@blocks": here("blocks"),
  "@illustrations": here("illustrations"),
  "@motion": here("motion"),
};

// Library files import each other as "@/components/ui/<name>" – find <name>.tsx in whichever library has it
function uiAlias(): Plugin {
  return {
    name: "trenchcoat-ui-alias",
    enforce: "pre",
    resolveId(id) {
      const m = id.match(/^@\/components\/ui\/(.+)$/);
      if (!m) return;
      for (const dir of Object.values(LIBS)) {
        const file = join(dir, `${m[1]}.tsx`);
        if (existsSync(file)) return file;
      }
    },
  };
}

/*
 * Clean twins, only while the React components are being ported to Lit (remediation plan, Part 2). Tests and the
 * gallery's Clean stage load "@components/<slug>-clean": the same source with Clean as its default look, made here
 * in memory – nothing is published or written to disk. "virtual:tc-clean" maps every slug to its loader.
 */
const CLEAN = "\0tc-clean:";
const SRC = here("src/components");
function cleanTwins(): Plugin {
  const slugs = () => readdirSync(SRC).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4));
  return {
    name: "trenchcoat-clean-twins",
    enforce: "pre",
    resolveId(id) {
      if (id === "virtual:tc-clean") return "\0virtual:tc-clean";
      // "@components/<slug>-clean", before or after the @components alias has made it a path into src/components
      const m = id.match(/^@components\/(.+)-clean$/) ?? (id.startsWith(`${SRC}/`) ? id.slice(SRC.length + 1).match(/^(.+)-clean$/) : null);
      if (m && existsSync(join(SRC, `${m[1]}.tsx`))) return `${CLEAN}${m[1]}`;
    },
    async load(id) {
      if (id === "\0virtual:tc-clean")
        return `export default {\n${slugs()
          .map((s) => `  ${JSON.stringify(s)}: () => import(${JSON.stringify(`@components/${s}-clean`)}),`)
          .join("\n")}\n};`;
      if (!id.startsWith(CLEAN)) return;
      const slug = id.slice(CLEAN.length);
      const source = readFileSync(join(SRC, `${slug}.tsx`), "utf8")
        .replace(/const DEFAULT_LOOK: Look = "standard";/, 'const DEFAULT_LOOK: Look = "clean";')
        .replace(/from "\.\.\/internal\//g, `from "${here("src/internal")}/`);
      const { code } = await transformWithEsbuild(source, `${slug}-clean.tsx`, { loader: "tsx", jsx: "automatic", sourcemap: "inline" });
      return code;
    },
  };
}

// A frozen page can't time its own test out: Linux WebKit on CI now and then stops mid-file (the update-budgets test,
// a few times a week) and the shard sat silent until the job's 30-minute limit. A test that might freeze reports each
// step here (`await commands.watchdog("mounting tc-x")`) and null when done; this side, which keeps running, ends the run
// when no report comes for WATCHDOG_MS, naming the last step reached
const WATCHDOG_MS = 90_000;
const watchdogs = new Map<string, ReturnType<typeof setTimeout>>();
function watchdog(ctx: { sessionId: string; testPath?: string; project: { name: string } }, step: string | null) {
  clearTimeout(watchdogs.get(ctx.sessionId));
  watchdogs.delete(ctx.sessionId);
  if (step === null) return;
  const timer = setTimeout(() => {
    const file = ctx.testPath ? ctx.testPath.replace(`${process.cwd()}/`, "") : "a test file";
    console.error(`\n${process.env.GITHUB_ACTIONS ? "::error::" : ""}The page stopped responding: ${file} (${ctx.project.name}) sent nothing for ${WATCHDOG_MS / 1000} s after "${step}". Ending the run.\n`);
    process.exit(1);
  }, WATCHDOG_MS);
  watchdogs.set(ctx.sessionId, timer);
}

export default defineConfig({
  root: here("app"),
  plugins: [cleanTwins(), uiAlias(), react()],
  // The Lit elements use standard decorators, which no browser ships yet: esbuild lowers them
  esbuild: { target: "es2022" },
  // Blocks built on the elements import them as a consumer would, from "@adamstavely/trenchcoat/react" (decision O): here that is
  // the source, so the gallery and tests run the elements being edited, not a stale dist
  resolve: { alias: { ...LIBS, "@adamstavely/trenchcoat/react": here("src/elements/react.ts"), "@adamstavely/trenchcoat/look-provider": here("src/elements/internal/look.ts"), "@adamstavely/trenchcoat/illustrations/spot": here("illustrations/spot") } },
  server: { port: 5199, fs: { allow: [here(".")] } },
  build: { outDir: here("dist-gallery"), emptyOutDir: true },
  test: {
    root: here("."),
    testTimeout: 30_000,
    // Bound browser contention so animation and observer tests receive frames on CI workers.
    maxWorkers: 2,
    // Tests that reproduce a missing .catch() raise an unhandled rejection on purpose; they tag it "[expected]"
    onUnhandledError: (error) => (String((error as Error)?.message).includes("[expected]") ? false : undefined),
    projects: [
      // The React components, in jsdom
      {
        extends: true,
        test: { name: "react", environment: "jsdom", include: ["tests/**/*.test.{ts,tsx}"], exclude: ["tests/elements/**"], setupFiles: ["tests/setup.ts"] },
      },
      // The Lit elements, in real browsers (decision L12): Chromium, Firefox and WebKit through Playwright
      {
        extends: true,
        test: {
          name: "elements",
          include: ["tests/elements/**/*.test.ts"],
          setupFiles: ["tests/elements/setup.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            screenshotFailures: false,
            instances: [{ browser: "chromium" }, { browser: "firefox" }, { browser: "webkit" }],
            // Print styles are tested under real print media: await commands.emulateMedia("print"), then null to undo
            commands: {
              watchdog,
              emulateMedia: async (ctx, media: "print" | "screen" | null) => {
                if (ctx.provider.name !== "playwright") throw new Error("emulateMedia needs the Playwright provider");
                await (ctx as unknown as { page: { emulateMedia(o: { media: "print" | "screen" | null }): Promise<void> } }).page.emulateMedia({ media });
              },
            },
          },
        },
      },
    ],
  },
});
