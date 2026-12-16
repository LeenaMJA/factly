"use client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bird,
  BookMarked,
  Bookmark,
  Feather,
  Flower2,
  Footprints,
  Hourglass,
  Leaf,
  LibraryBig,
  LockKeyhole,
  MessagesSquare,
  Paintbrush,
  Rabbit,
  Search,
  Ship,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { catalog, statuses, type Shelf, type Status } from "./catalog";
import "./books.css";

const motifs: Record<string, LucideIcon> = {
  "11": Rabbit,
  "84": Zap,
  "1342": Flower2,
  "23": BookMarked,
  "35": Hourglass,
  "55": Footprints,
  "1661": Search,
  "113": Bird,
  "2701": Ship,
  "45": Leaf,
  "20203": Feather,
  "74": Paintbrush,
};

async function request(
  change?: { book: string; status: Status | null },
  signal?: AbortSignal,
) {
  const res = await fetch("/api/books", {
    cache: "no-store",
    signal,
    ...(change && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "shelf", ...change }),
    }),
  });
  if (res.status === 401 || res.status === 403) location.reload();
  const data = (await res.json()) as { shelf: Shelf; error?: string };
  if (!res.ok) throw new Error(data.error || "Couldn’t load your shelf.");
  return data.shelf;
}

function clean(value: string) {
  return value.toLowerCase().replace(/[’'.,\s-]/g, "");
}

export default function Books() {
  const [term, setTerm] = useState("");
  const [mine, setMine] = useState(false);
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    request(undefined, controller.signal)
      .then(setShelf)
      .catch(() => {
        if (!controller.signal.aborted) setError("Couldn’t load your shelf.");
      });
    return () => controller.abort();
  }, [attempt]);

  async function save(book: string, status: Status | null) {
    if (!shelf || busy) return;
    setBusy(book);
    setError("");
    try {
      setShelf(await request({ book, status }));
    } catch (e) {
      setError(
        e instanceof Error &&
          !(e instanceof TypeError || e instanceof SyntaxError)
          ? e.message
          : "Couldn’t save that change. Try again.",
      );
    } finally {
      setBusy("");
    }
  }

  const count = Object.keys(shelf ?? {}).length;
  const titles = catalog.filter(
    (b) =>
      (!mine || shelf?.[b.id]) &&
      clean([b.title, b.author, b.genre].join(" ")).includes(clean(term)),
  );
  function switchView(privateShelf: boolean) {
    setMine(privateShelf);
    setTerm("");
  }
  return (
    <>
      <div className="top">
        <h1>Books</h1>
        <a className="textLink" href="#trivia/new-books">
          <Trophy size={18} />
          Play book trivia
        </a>
      </div>
      <div className="bk-tools">
        <label className="search">
          <Search size={19} />
          <input
            type="search"
            aria-label="Search books"
            placeholder="Search title, author or genre"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        <div className="tabs">
          <button aria-pressed={!mine} onClick={() => switchView(false)}>
            Discover
          </button>
          <button aria-pressed={mine} onClick={() => switchView(true)}>
            My shelf{shelf ? " (" + count + ")" : ""}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="bk-error">
          {error}{" "}
          {!shelf && (
            <button
              onClick={() => {
                setError("");
                retry((x) => x + 1);
              }}
            >
              Retry
            </button>
          )}
        </p>
      )}
      {mine && (
        <p className="bk-private">
          <LockKeyhole size={15} />
          Only you can see your shelf.
        </p>
      )}
      {mine && !shelf ? (
        !error && <p role="status">Opening your shelf…</p>
      ) : !titles.length ? (
        <div className="box bk-empty">
          <LibraryBig size={31} />
          {mine && !count ? (
            <>
              <h2>Your shelf is empty</h2>
              <p>Tap the bookmark on a book to save it here.</p>
              <button className="outline" onClick={() => switchView(false)}>
                Discover books
              </button>
            </>
          ) : (
            <>
              <h2>No matching books</h2>
              <button className="outline" onClick={() => setTerm("")}>
                Clear search
              </button>
            </>
          )}
        </div>
      ) : (
        titles.map((b) => {
          const Motif = motifs[b.id] ?? BookMarked;
          const status = shelf?.[b.id];
          const label = status
            ? "Remove " + b.title + " from my shelf"
            : "Save " + b.title + " to my shelf";
          return (
            <article key={b.id} className="box bk-card">
              <div
                className="bk-cover"
                style={{ backgroundColor: b.color, color: b.ink }}
                aria-hidden="true"
              >
                <span>✦</span>
                <strong>{b.title}</strong>
                <Motif />
                <i>{b.author.split(" ").at(-1)}</i>
              </div>
              <header>
                <div className="bk-genre">{b.genre}</div>
                <h2>{b.title}</h2>
                <p>{b.author}</p>
              </header>
              <button
                className="icon bk-save"
                aria-label={label}
                title={label}
                aria-pressed={!!status}
                disabled={!shelf || !!busy}
                onClick={() => save(b.id, status ? null : statuses[0])}
              >
                <Bookmark size={20} fill={status ? "currentColor" : "none"} />
              </button>
              <p className="bk-fact">{b.fact}</p>
              <div className="bk-links">
                <div className="bk-actions">
                  <a
                    href={
                      "https://www.gutenberg.org/cache/epub/" +
                      b.id +
                      "/pg" +
                      b.id +
                      "-images.html"
                    }
                    title="Read on Project Gutenberg"
                    aria-label={
                      "Read " + b.title + " free on Project Gutenberg"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Read free <ArrowUpRight size={17} />
                  </a>
                  <a
                    href={"#discuss/book-" + b.id}
                    aria-label={"Discuss " + b.title}
                  >
                    <MessagesSquare size={17} />
                    Discuss
                  </a>
                </div>
                {busy === b.id ? (
                  <small role="status">Saving…</small>
                ) : (
                  status && (
                    <select
                      aria-label={"Reading status for " + b.title}
                      value={status}
                      onChange={(e) => save(b.id, e.target.value as Status)}
                      disabled={!!busy}
                    >
                      {statuses.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  )
                )}
              </div>
            </article>
          );
        })
      )}
      {!!titles.length && (
        <p className="bk-source">
          Facts and full texts from Project Gutenberg.
        </p>
      )}
    </>
  );
}
