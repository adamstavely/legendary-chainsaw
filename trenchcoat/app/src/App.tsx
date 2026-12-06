import { Component, createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DocsPage } from "./docs/DocsPage";
import { FOUNDATIONS, Foundations } from "./docs/Foundations";
import { GUIDANCE } from "./docs/guidance";
import { CATEGORIES, ENTRIES, LIBRARY_INFO, type Entry, type LibraryInfo } from "./registry";
import { DOCUMENTED } from "./catalog";
import { categorySlug, initials, thumbFor } from "./thumbs";

type Theme = "light" | "dark" | "system";

const THEMES: Theme[] = ["light", "dark", "system"];
const THEME_KEY = "trenchcoat-gallery-theme";
/** The stages' theme – set as data-tc-theme, the mechanism tokens.css documents (chrome stays light) */
const ThemeContext = createContext<Theme>("light");

function useStoredTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return THEMES.includes(saved as Theme) ? (saved as Theme) : "light";
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // storage unavailable – the choice just isn't remembered
    }
  }, [theme]);
  return [theme, setTheme] as const;
}

function useHash() {
  const [hash, setHash] = useState(() => decodeURIComponent(location.hash.slice(2)));
  useEffect(() => {
    const on = () => setHash(decodeURIComponent(location.hash.slice(2)));
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return hash;
}

const entriesOf = (library: string) => ENTRIES.filter((e) => e.library === library);

/** A component category page's route; other libraries have one section, the library page itself */
const categoryHref = (library: string, category: string) =>
  library === "components" ? `#/library/components/${categorySlug(category)}` : `#/library/${library}`;
/** The README line up to its first dash or full stop – the tiles' one-line description */
const summary = (description: string) => description.replace(/`/g, "").split(/ – |\. /)[0].replace(/\.$/, "");

/** Entries grouped by category, in sidebar order, empty groups dropped */
function grouped(list: Entry[]) {
  return CATEGORIES.map((cat) => [cat, list.filter((e) => e.category === cat)] as const)
    .concat([["Other", list.filter((e) => !CATEGORIES.includes(e.category))]])
    .filter(([, items]) => items.length > 0);
}

export function App() {
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useStoredTheme();
  const route = useHash();
  // Opening a result (or any page) leaves search, or the results would keep covering the page
  useEffect(() => setQuery(""), [route]);
  // #/<id> or #/<id>/<section> – ids can hold a slash (illustrations/voice-orb), so the longest match wins
  const focused = ENTRIES.filter((e) => route === e.id || route.startsWith(`${e.id}/`)).sort((a, b) => b.id.length - a.id.length)[0];
  const section = focused && route.length > focused.id.length ? route.slice(focused.id.length + 1) : "";
  const library = LIBRARY_INFO.find((l) => route === `library/${l.key}`);
  // #/library/components/<category>
  const category = route.startsWith("library/components/")
    ? CATEGORIES.find((c) => categorySlug(c) === route.slice("library/components/".length) && entriesOf("components").some((e) => e.category === c))
    : undefined;
  const foundation = route.startsWith("foundations/") ? route.slice("foundations/".length) : null;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    // Names, descriptions and the docs pages' guidance text
    return ENTRIES.filter((e) => `${e.name} ${e.slug} ${e.library} ${e.description} ${GUIDANCE[e.slug]?.text ?? ""}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href="#/">
          <span className="logo" aria-hidden>
            ◐
          </span>
          Trenchcoat
        </a>
        <span className="count">
          {ENTRIES.length} items
        </span>
        <div className="spacer" />
        <input className="search" type="search" placeholder="Search everything…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="seg" role="radiogroup" aria-label="Theme of the previews">
          {THEMES.map((t) => (
            <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? "on" : ""} onClick={() => setTheme(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <nav className="sidebar">
        <a href="#/" className={`navtop ${route === "" ? "active" : ""}`}>
          Overview
        </a>
        <div className="navlib">
          <div className="navlibhead">Foundations</div>
          <div className="navgroup">
            {FOUNDATIONS.map(([id, title]) => (
              <a key={id} href={`#/foundations/${id}`} className={foundation === id ? "active" : ""}>
                {title}
              </a>
            ))}
          </div>
        </div>
        {LIBRARY_INFO.map((lib) => {
          const groups = grouped(entriesOf(lib.key));
          return (
            <div key={lib.key} className="navlib">
              <a href={`#/library/${lib.key}`} className={`navlibhead ${library?.key === lib.key ? "active" : ""}`}>
                {lib.label} <span className="muted">{entriesOf(lib.key).length}</span>
              </a>
              {groups.map(([cat, list]) => (
                <div key={cat} className="navgroup">
                  {groups.length > 1 && (
                    <a href={categoryHref(lib.key, cat)} className={`navcat ${category === cat ? "active" : ""}`}>
                      {cat}
                    </a>
                  )}
                  {list.map((e) => (
                    <a key={e.id} href={`#/${e.id}`} className={focused?.id === e.id ? "active" : ""}>
                      {e.name}
                      {!e.Demo && <span className="dot" title="No demo yet" />}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          );
        })}
      </nav>

      <main className="main">
        <ThemeContext.Provider value={theme}>
        {results ? (
          <Results list={results} query={query} onOpen={() => setQuery("")} />
        ) : foundation ? (
          <Foundations key={foundation} page={foundation} />
        ) : focused ? (
          <FocusView entry={focused} section={section} />
        ) : category ? (
          <CategoryPage category={category} />
        ) : library ? (
          <LibraryPage lib={library} />
        ) : (
          <Home />
        )}
        </ThemeContext.Provider>
      </main>
    </div>
  );
}

/** Tiles grouped by category, each heading linking to its category page */
function Sections({ list }: { list: Entry[] }) {
  const groups = grouped(list);
  return (
    <>
      {groups.map(([cat, items]) => (
        <section key={cat} aria-labelledby={groups.length > 1 ? `cat-${categorySlug(cat)}` : undefined}>
          {groups.length > 1 && (
            <h2 className="cathead" id={`cat-${categorySlug(cat)}`}>
              <a href={categoryHref(items[0].library, cat)}>{cat}</a> <span className="muted">{items.length}</span>
            </h2>
          )}
          <TileGrid list={items} level={groups.length > 1 ? 3 : 2} />
        </section>
      ))}
    </>
  );
}

function TileGrid({ list, level }: { list: Entry[]; level: 2 | 3 }) {
  return (
    <ul className="tiles" role="list">
      {list.map((e) => (
        <li key={e.id}>
          <Tile entry={e} level={level} />
        </li>
      ))}
    </ul>
  );
}

/** The demo's thumbnail in the previews' theme (System follows the OS), or the item's initials when none exists */
function Thumb({ entry, className = "" }: { entry: Entry; className?: string }) {
  const theme = useContext(ThemeContext);
  const light = thumbFor(entry, "light");
  const dark = thumbFor(entry, "dark");
  const img = (src: string) => <img src={src} alt="" width={320} height={200} loading="lazy" decoding="async" />;
  return (
    <div className={`thumb ${className}`} data-theme={theme}>
      {!light && !dark ? (
        <span className="thumb-initials" aria-hidden>
          {initials(entry.name)}
        </span>
      ) : theme === "system" && light && dark ? (
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet={dark} />
          {img(light)}
        </picture>
      ) : (
        img((theme === "dark" ? (dark ?? light) : (light ?? dark))!)
      )}
    </div>
  );
}

/** An overview tile: the name is the link (stretched over the tile), so the image needs no alt text of its own */
function Tile({ entry, level }: { entry: Entry; level: 2 | 3 }) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <article className="tile">
      <Thumb entry={entry} />
      <div className="tile-text">
        <Heading className="tile-name">
          <a href={`#/${entry.id}`}>{entry.name}</a>
        </Heading>
        <p className="tile-desc">{summary(entry.description)}</p>
      </div>
    </article>
  );
}

/** `onOpen` runs when a result is clicked – also the page already showing, where the route doesn't change */
function Results({ list, query, onOpen }: { list: Entry[]; query: string; onOpen: () => void }) {
  if (!list.length) return <p className="empty">Nothing matches “{query}”.</p>;
  return (
    <>
      <header className="libhead">
        <h1>Search</h1>
        <p className="muted" role="status">
          {list.length} {list.length === 1 ? "item matches" : "items match"} “{query.trim()}”
        </p>
      </header>
      <div onClick={(e) => (e.target as Element).closest("a[href^='#/']") && onOpen()}>
        <Sections list={list} />
      </div>
    </>
  );
}

function LibraryPage({ lib }: { lib: LibraryInfo }) {
  const list = entriesOf(lib.key);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [lib]);
  return (
    <>
      <header className="libhead">
        <a href="#/" className="crumb">
          ← Overview
        </a>
        <h1>{lib.label}</h1>
        <p className="tagline">{lib.tagline}</p>
        <p className="about">{lib.about}</p>
        <p className="muted">
          {list.length} items
        </p>
      </header>
      <Sections list={list} />
    </>
  );
}

/** One component category's tiles: #/library/components/<category> */
function CategoryPage({ category }: { category: string }) {
  const list = entriesOf("components").filter((e) => e.category === category);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [category]);
  return (
    <>
      <header className="libhead">
        <a href="#/library/components" className="crumb">
          ← Components
        </a>
        <h1>{category}</h1>
        <p className="muted">
          {list.length} components
        </p>
      </header>
      <TileGrid list={list} level={2} />
    </>
  );
}

/** Three recognisable pieces per library for the home page's cards */
const TEASERS: Record<string, string[]> = {
  components: ["agent-plan", "kpi-chart", "chat-composer"],
  blocks: ["oversight-home", "session-panel", "task-board"],
  illustrations: ["voice-orb", "world-map", "glass-folder"],
  motion: ["number-ticker", "gradient-text", "tilt-card"],
};
const teaser = (library: string) => {
  const list = entriesOf(library);
  const picked = (TEASERS[library] ?? []).map((slug) => list.find((e) => e.slug === slug)).filter((e): e is Entry => Boolean(e));
  return [...picked, ...list.filter((e) => !picked.includes(e))].slice(0, 3);
};

/** The landing page: what Trenchcoat is and the four libraries */
function Home() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="home">
      <section className="hero">
        <h1>Trenchcoat</h1>
        <p className="lede">
          A UI kit for AI-native products. Components, illustrations and motion are moving to Lit web components that any framework
          can use, packaged with one stylesheet, <code>tokens.css</code>. Blocks are single React files you can copy.
        </p>
        <div className="stats">
          {LIBRARY_INFO.map((lib) => (
            <a key={lib.key} href={`#/library/${lib.key}`}>
              <strong>{entriesOf(lib.key).length}</strong>
              <span>{lib.label}</span>
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2 className="cathead">What's inside</h2>
        <p className="intro">
          The libraries stack: <b>Motion</b> primitives add movement, <b>Components</b> are the interactive pieces, and <b>Blocks</b> combine
          components into sections. <b>Illustrations</b> sit alongside for empty states and marketing.
        </p>
        <div className="layers" aria-hidden>
          <span>Motion</span>→<span>Components</span>→<span>Blocks</span>
          <span className="aside">+ Illustrations</span>
        </div>
        <div className="libgrid">
          {LIBRARY_INFO.map((lib) => {
            const list = entriesOf(lib.key);
            return (
              <a key={lib.key} className="libcard" href={`#/library/${lib.key}`}>
                <div className="libthumbs" aria-hidden>
                  {teaser(lib.key).map((e) => (
                    <Thumb key={e.id} entry={e} />
                  ))}
                </div>
                <div className="libcardhead">
                  <h3>{lib.label}</h3>
                  <span className="muted">
                    {list.length} items
                  </span>
                </div>
                <p className="tagline">{lib.tagline}</p>
                <p>{lib.about}</p>
                <p className="examples">
                  {list
                    .slice(0, 5)
                    .map((e) => e.name)
                    .join(" · ")}
                  {list.length > 5 && " …"}
                </p>
                <span className="go">Browse {lib.label} →</span>
              </a>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="cathead">Using a file</h2>
        <ol className="steps">
          <li>
            Components need <code>tokens/tokens.css</code> on the page – it holds every value they use. While they're ported to Lit, copy{" "}
            <code>src/components/&lt;name&gt;.tsx</code> together with <code>src/internal/</code>.
          </li>
          <li>
            Blocks, Illustrations and Motion are self-contained: copy the file into your project, e.g. <code>components/ui/</code>, and
            import it from there.
          </li>
          <li>
            If it imports another piece as <code>@/components/ui/&lt;name&gt;</code>, copy that file alongside – Blocks build on
            components like Button and Kpi Chart.
          </li>
          <li>
            The styles are injected by the file itself. Theme it by overriding <code>--tc-</code> tokens in <code>tokens/tokens.css</code> or
            on any ancestor. Dark mode: <code>data-tc-theme="dark"</code> (or{" "}
            <code>.dark</code>) on an ancestor, <code>data-tc-theme="system"</code> to follow the OS. Reduced motion is respected automatically.
          </li>
          <li>Open any item here to see its file name, and use Replay to restart its animations.</li>
        </ol>
      </section>
    </div>
  );
}


function FocusView({ entry, section }: { entry: Entry; section: string }) {
  const i = ENTRIES.indexOf(entry);
  const prev = ENTRIES[(i - 1 + ENTRIES.length) % ENTRIES.length];
  const next = ENTRIES[(i + 1) % ENTRIES.length];
  const lib = LIBRARY_INFO.find((l) => l.key === entry.library)!;
  useEffect(() => {
    if (!DOCUMENTED.has(entry.library)) window.scrollTo(0, 0);
  }, [entry]);
  if (DOCUMENTED.has(entry.library)) {
    return (
      <div className="focus">
        <div className="focusnav">
          <a href={`#/library/${lib.key}`}>← {lib.label}</a>
          <div className="spacer" />
          <a href={`#/${prev.id}`}>‹ {prev.name}</a>
          <a href={`#/${next.id}`}>{next.name} ›</a>
        </div>
        <DocsPage entry={entry} section={section} example={<Card key={entry.id} entry={entry} large stagesOnly />} />
      </div>
    );
  }
  return (
    <div className="focus">
      <div className="focusnav">
        <a href={`#/library/${lib.key}`}>← {lib.label}</a>
        <div className="spacer" />
        <a href={`#/${prev.id}`}>‹ {prev.name}</a>
        <a href={`#/${next.id}`}>{next.name} ›</a>
      </div>
      <Card key={entry.id} entry={entry} large />
    </div>
  );
}

function Card({ entry, large = false, stagesOnly = false }: { entry: Entry; large?: boolean; stagesOnly?: boolean }) {
  const [run, setRun] = useState(0);

  return (
    <article className={`card layout-${entry.layout} ${large ? "large" : ""} ${stagesOnly ? "stages-only" : ""}`} id={entry.id}>
      {stagesOnly ? (
        <div className="cardhead slim">
          <div className="spacer" />
          <button className="ghost" onClick={() => setRun((n) => n + 1)} title="Remount the component to replay its animations">
            ↻ Replay
          </button>
        </div>
      ) : (
      <div className="cardhead">
        <div className="titles">
          <h3>
            <a href={`#/${entry.id}`}>{entry.name}</a>
          </h3>
          <p>{entry.description}</p>
        </div>
        <div className="actions">
          <button className="ghost" onClick={() => setRun((n) => n + 1)} title="Remount the component to replay its animations">
            ↻ Replay
          </button>
          {!large && (
            <a className="ghost" href={`#/${entry.id}`}>
              Open
            </a>
          )}
        </div>
      </div>
      )}
      <div className="stages">
        <div className="stagewrap">
          <div className="stagelabel">
            <code>{entry.file}</code>
          </div>
          <LazyStage key={`${entry.id}-${run}`} entry={entry} eager={large} />
        </div>
      </div>
    </article>
  );
}

/** Mounts the live component only while it is near the viewport, so 65 animated components don't all run at once. */
function LazyStage({ entry, eager }: { entry: Entry; eager: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(eager);
  const [mod, setMod] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (eager) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "600px 0px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!near || mod) return;
    entry.load().then(setMod, (e) => setError(String(e)));
  }, [near, mod, entry]);

  const Demo = entry.Demo;
  const theme = useContext(ThemeContext);
  return (
    <div className={`stage stage-${entry.layout} ${eager ? "tall" : ""}`} data-tc-theme={theme} ref={ref}>
      {error ? (
        <Failure message={error} />
      ) : !Demo ? (
        <div className="placeholder">No demo written for this component yet.</div>
      ) : near && mod ? (
        <Boundary>
          <Demo ui={mod} />
        </Boundary>
      ) : (
        <div className="placeholder">Loading…</div>
      )}
    </div>
  );
}

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <Failure message={this.state.error.message} /> : this.props.children;
  }
}

function Failure({ message }: { message: string }) {
  return (
    <div className="failure">
      <strong>Failed to render</strong>
      <pre>{message}</pre>
    </div>
  );
}
