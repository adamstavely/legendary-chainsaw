/*
 * Stack traces as printed by the runtimes <tc-stack-trace> reads, parsed into an error, its frames (most recent call
 * first) and the error that caused it. No DOM: it runs on a server too.
 *
 *   V8 (Chrome, Node, Deno):  "TypeError: x is undefined\n    at parseRow (src/import.ts:42:7)" – Node's "[cause]:"
 *   Firefox / Safari:         "parseRow@src/import.ts:42:7" (the message isn't in the stack; pass `error`)
 *   Python:                   "Traceback (most recent call last):\n  File \"etl/load.py\", line 88, in load" … "ValueError: …",
 *                             with chained exceptions ("The above exception was the direct cause …") – oldest first
 *                             as printed, turned around so the newest frame comes first like the others
 *   Java / JVM:               "java.lang.IllegalStateException: …\n\tat org.x.Loader.load(Loader.java:42)", "Caused by:",
 *                             "... 12 more"
 */

/** Source lines around a frame: `lines[0]` is line `start` */
export type StackSource = { start: number; lines: string[] };
/** One call on the stack */
export type StackFrame = {
  /** The function or method; empty for top-level code */
  fn?: string;
  /** The file (or URL, or module) */
  file: string;
  line?: number;
  column?: number;
  /** A dependency or the runtime's own frame. Unset, it's worked out from the path */
  library?: boolean;
  /** Source lines to show under the frame */
  source?: StackSource;
};
/** The error: its type and message */
export type StackError = { name: string; message: string };
/** An error with its frames, and the error that caused it */
export type StackTraceData = {
  error: StackError;
  frames: StackFrame[];
  /** Frames the runtime left out as the same as the error below ("... 12 more") */
  omitted?: number;
  cause?: StackTraceData;
};

const V8 = /^\s*at\s+(?:async\s+)?(?:(.*?)\s+\()?(.*?)(?::(\d+))?(?::(\d+))?\)?\s*$/;
const GECKO = /^\s*(.*?)@(.*?)(?::(\d+))?(?::(\d+))?\s*$/;
const PY_FRAME = /^\s*File "(.+?)", line (\d+)(?:, in (.+))?\s*$/;
const JAVA = /^\s*at\s+([\w$.<>/\-]+)\((.*?)\)\s*$/;
const PY_CHAIN = /^(?:The above exception was the direct cause of the following exception:|During handling of the above exception, another exception occurred:)\s*$/;

/** "TypeError: x" → { name: "TypeError", message: "x" }; a line without a type is all message */
export function splitError(line: string): StackError {
  const m = /^\s*([A-Za-z_$][\w$.]*(?:\[[^\]]*\])?):(?:\s(.*)|$)/.exec(line);
  if (m && !/\s/.test(m[1])) return { name: m[1], message: (m[2] ?? "").trim() };
  return { name: "Error", message: line.trim() };
}

/** A frame from a dependency or the runtime: node_modules, node:, site-packages, java.*, native code … or, with a
 *  project root, an absolute path outside it */
export function isLibraryFrame(f: StackFrame, projectRoot = ""): boolean {
  if (f.library !== undefined) return f.library;
  const file = f.file ?? "";
  if (/node_modules|^node:|(?:^|[/(])internal\/|<anonymous>|^index \d+$|<frozen |site-packages|dist-packages|[/\\]lib[/\\]python\d|^native$|Native Method|Unknown Source|^\[native code\]$/.test(file)) return true;
  if (/^(?:java|javax|jdk|sun|kotlin|kotlinx|scala|org\.junit|org\.springframework)\./.test(f.fn ?? "")) return true;
  const root = projectRoot.replace(/^file:\/\//, "");
  if (root) {
    const path = file.replace(/^file:\/\//, "");
    if (/^(?:\/|[A-Za-z]:[\\/]|https?:)/.test(path) && !path.startsWith(root)) return true;
  }
  return false;
}

/** The file as shown: without file:// and the project root */
export function displayFile(file: string, projectRoot = "") {
  let path = file.replace(/^file:\/\//, "");
  const root = projectRoot.replace(/^file:\/\//, "").replace(/[\\/]+$/, "");
  if (root && path.startsWith(`${root}/`)) path = path.slice(root.length + 1);
  else if (root && path.startsWith(`${root}\\`)) path = path.slice(root.length + 1);
  return path;
}

const num = (s: string | undefined) => (s === undefined ? undefined : Number(s));

function parsePython(text: string): StackTraceData {
  // Each part: a traceback and the exception line after it; parts are oldest first, joined by the chain sentences
  const parts: StackTraceData[] = [];
  let frames: StackFrame[] = [];
  let lastLine: string | undefined;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim() || /^Traceback \(most recent call last\):/.test(l.trim())) continue;
    if (PY_CHAIN.test(l.trim())) continue;
    const f = PY_FRAME.exec(l);
    if (f) {
      const frame: StackFrame = { file: f[1], line: Number(f[2]), fn: f[3] && f[3] !== "<module>" ? f[3] : undefined };
      // The source line printed under it, then maybe a row of ^^^ under that
      const next = lines[i + 1];
      if (next !== undefined && /^\s{4,}\S/.test(next) && !PY_FRAME.test(next)) {
        frame.source = { start: frame.line!, lines: [next.trim()] };
        i++;
        if (/^\s*[~^\s]+$/.test(lines[i + 1] ?? "x") && /[~^]/.test(lines[i + 1] ?? "")) i++;
      }
      frames.push(frame);
      continue;
    }
    if (/^\S/.test(l)) {
      // The exception line ends a part; a message can run over several lines until the next traceback
      const err = splitError(l);
      let j = i + 1;
      while (j < lines.length && lines[j].trim() && !PY_CHAIN.test(lines[j].trim()) && !/^Traceback /.test(lines[j]) && !PY_FRAME.test(lines[j])) err.message += `\n${lines[j++]}`;
      i = j - 1;
      parts.push({ error: err, frames: frames.reverse() });
      frames = [];
      lastLine = l;
    }
  }
  if (frames.length) parts.push({ error: lastLine ? splitError(lastLine) : { name: "Error", message: "" }, frames: frames.reverse() });
  // The last part is the error raised; each one before it caused the next
  let out: StackTraceData | undefined;
  for (const p of parts) out = { ...p, cause: out };
  return out ?? { error: { name: "Error", message: "" }, frames: [] };
}

/** One JS or JVM error and what follows it; returns the trace and the index of the line where its cause starts */
function parseBlock(lines: string[], from: number): [StackTraceData, number] {
  const head: string[] = [];
  const frames: StackFrame[] = [];
  let omitted: number | undefined;
  let i = from;
  for (; i < lines.length; i++) {
    // Node opens "{" after the last frame when the error has a cause or extra properties
    const raw = lines[i].replace(/\s*\{\s*$/, "");
    const l = raw.trim();
    if (!l || l === "}" || l === "{") continue;
    if (i > from && (/^Caused by:/.test(l) || /^\[cause\]:/.test(l))) break;
    if (/^Suppressed:/.test(l)) break;
    const more = /^\.\.\.\s*(\d+)\s+more$/.exec(l);
    if (more) {
      omitted = Number(more[1]);
      continue;
    }
    const java = JAVA.exec(raw);
    if (java && /^\s*at\s/.test(raw) && !/:\d+:\d+\)?\s*$/.test(raw)) {
      const [where, line] = java[2].split(":");
      frames.push({ fn: java[1], file: where, line: num(line) });
      continue;
    }
    if (/^\s*at\s/.test(raw)) {
      const m = V8.exec(raw)!;
      // "at fn (file:1:2)", "at file:1:2", "at fn (native)"
      if (m[1] === undefined && m[3] === undefined) frames.push({ fn: m[2], file: "<anonymous>" });
      else frames.push({ fn: m[1]?.replace(/^new /, "new ") || undefined, file: m[2], line: num(m[3]), column: num(m[4]) });
      continue;
    }
    const g = /^[^\s@]*@\S/.test(l) ? GECKO.exec(l) : null;
    if (g && (g[3] !== undefined || /^\[native code\]$/.test(g[2]))) {
      frames.push({ fn: g[1] || undefined, file: g[2], line: num(g[3]), column: num(g[4]) });
      continue;
    }
    if (!frames.length) head.push(l.replace(/^(?:Caused by:|\[cause\]:)\s*/, "").replace(/\s*\{$/, ""));
  }
  const first = head[0] ?? "";
  const error = first ? splitError(first) : { name: "Error", message: "" };
  if (head.length > 1) error.message = [error.message, ...head.slice(1)].filter(Boolean).join("\n");
  return [{ error, frames, omitted }, i];
}

/** A Firefox / Safari stack: frames only */
function isGecko(lines: string[]) {
  const framesLike = lines.filter((l) => l.trim());
  return framesLike.length > 0 && framesLike.every((l) => /@/.test(l) || /^\s*$/.test(l)) && framesLike.some((l) => /@.*:\d+(?::\d+)?\s*$/.test(l));
}

/** Parses a printed stack (V8, Firefox / Safari, Python or JVM) into the error, its frames and its causes */
export function parseStack(text: string): StackTraceData {
  const src = (text ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  if (/^\s*Traceback \(most recent call last\):/m.test(src) || /^\s*File ".+", line \d+/m.test(src)) return parsePython(src);
  const lines = src.split("\n");
  if (isGecko(lines)) {
    const frames: StackFrame[] = [];
    for (const l of lines) {
      const g = GECKO.exec(l.trim());
      if (l.trim() && g) frames.push({ fn: g[1] || undefined, file: g[2], line: num(g[3]), column: num(g[4]) });
    }
    return { error: { name: "Error", message: "" }, frames };
  }
  // JS and JVM: an error, then its frames, then "Caused by:" / "[cause]:" and the next one
  const chain: StackTraceData[] = [];
  let i = 0;
  while (i < lines.length) {
    const [t, next] = parseBlock(lines, i);
    if (t.frames.length || t.error.message || t.error.name !== "Error" || !chain.length) chain.push(t);
    if (next <= i) break;
    i = next;
    if (i >= lines.length) break;
    if (/^Suppressed:/.test(lines[i].trim())) break;
  }
  for (let k = chain.length - 2; k >= 0; k--) chain[k].cause = chain[k + 1];
  return chain[0] ?? { error: { name: "Error", message: "" }, frames: [] };
}

/** The trace as text again, in V8's shape – what Copy copies when no raw stack was given */
export function formatStack(t: StackTraceData, depth = 0): string {
  const head = `${depth ? "Caused by: " : ""}${t.error.name}${t.error.message ? `: ${t.error.message}` : ""}`;
  const frames = t.frames.map((f) => `    at ${f.fn ? `${f.fn} (` : ""}${f.file}${f.line !== undefined ? `:${f.line}` : ""}${f.column !== undefined ? `:${f.column}` : ""}${f.fn ? ")" : ""}`);
  const more = t.omitted ? [`    ... ${t.omitted} more`] : [];
  return [head, ...frames, ...more, ...(t.cause ? [formatStack(t.cause, depth + 1)] : [])].join("\n");
}
