"use client";
import { useState, useRef, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clapperboard,
  EyeOff,
  Eye,
  Flag,
  Heart,
  Link2,
  MessagesSquare,
  Plus,
  Reply,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { age, Avatar, Modal } from "../parts";
import type { Person } from "../model";
import {
  titleLimit,
  messageLimit,
  type Medium,
  type Card,
  type Message,
  type Directory,
  type Conversation,
} from "./model";
import { promptFor, starters } from "./starters";
import { failure, request, useLive } from "./client";
import "./discussions.css";

type Props = {
  me: Person;
  editor: boolean;
  roomId?: string;
  focus?: string;
  go: (path: string) => void;
  notify: (message: string) => void;
};
function DiscussionPrint() {
  return (
    <svg
      className="ds-print"
      aria-hidden="true"
      viewBox="0 0 190 152"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g strokeWidth="2.3">
        <path d="m16 137 40-1m12 4 65-1m-14-4 49 1m-16 5h-10m-111 1h12" />
        <g stroke="none" fill="currentColor">
          <path d="M46 27Q48 42 59 44 48 46 46 59q-2-13-14-14 12-4 14-18ZM21 59q1 9 9 10-8 2-9 11-2-9-10-10 9-3 10-11Zm152-5q1 12 10 13-9 2-10 12-2-10-10-11 9-2 10-14Z" />
        </g>
        <path
          stroke="var(--accent)"
          strokeWidth="3"
          d="m58 20 5 8m5-12 3 5m86 9 6-6m-2 15 7-2m-98 20 6 3M26 29l5 5"
        />
        <g stroke="#20211c">
          <circle cx="113" cy="55" r="44" fill="var(--sun)" />
          <circle cx="113" cy="55" r="39" strokeWidth="1.5" />
          <circle cx="113" cy="55" r="5" />
          <g fill="#20211c">
            <circle cx="113" cy="31" r="8.5" />
            <circle cx="136" cy="47" r="9" />
            <circle cx="127" cy="74" r="8.5" />
            <circle cx="99" cy="74" r="8.5" />
            <circle cx="90" cy="47" r="9" />
          </g>
          <path
            strokeWidth="1.35"
            d="m102 27 3-4m16 4 1 6m-38 2 5-5m-8 9 2-2m55-5 4 4m-1 24 4-5m-4 10 4-5m-61-3 2 3m20-3 1 3m13-10 1 3"
          />
        </g>
        <g transform="rotate(5 91 106)">
          <path
            fill="currentColor"
            d="m28 74-19 49 69 4q9 9 20 0l77-6-25-51Z"
          />
          <path
            fill="var(--white)"
            d="m29 72-15 44 3 6q44-5 71 6 34-13 77-12l4-3-19-43Z"
          />
          <path
            fill="var(--white)"
            d="M89 124Q63 108 16 116l14-48q36-6 60 12 19-17 57-14l19 46q-36-3-77 12Z"
          />
          <path
            fill="var(--white)"
            d="M89 124Q68 101 24 108L35 61q35-3 55 19 19-21 50-20l19 45q-35-4-70 19Z"
          />
          <path d="m90 80-1 43m-53-24q23-2 43 9m20 2q19-12 42-13M105 78q12-10 24-10M42 69q23 0 38 13" />
          <path
            strokeWidth="1.55"
            d="M40 76q24 1 39 11M39 81q16 0 22 4M37 86q26 0 40 11m-41-5q16-1 28 5m39-11q15-10 31-12m-30 17q19-11 35-12m-36 18q16-10 27-11m-29 17q20-12 39-14m-15 19 3 1m3-3 3 1m2-2 4 1m-94 5h12m-21 1h4"
          />
          <path
            stroke="none"
            fill="currentColor"
            d="M91 115q3-19 2-38l-3 3-3-3q0 21 4 38ZM38 62l-3 1-11 45 7-1Zm94-1 20 42 7 2-19-45Z"
          />
          <path fill="var(--accent)" d="m112 113 13-4 8 30-10-6-5 10Z" />
        </g>
      </g>
    </svg>
  );
}
function MediaIcon({ medium }: { medium: Medium }) {
  return (
    <span className={"ds-media " + medium} aria-hidden="true">
      {medium === "book" ? <BookOpen size={23} /> : <Clapperboard size={23} />}
    </span>
  );
}
function typeName(medium: Medium) {
  return medium === "book" ? "Book" : "Movie";
}
function Retry({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="ds-error">
      {message}
      <button onClick={retry}>Retry</button>
    </div>
  );
}
function Pages({
  page,
  more,
  change,
}: {
  page: number;
  more: boolean;
  change: (page: number) => void;
}) {
  function turn(next: number) {
    change(next);
    window.scrollTo(0, 0);
  }
  if (!page && !more) return null;
  return (
    <div className="ds-pages">
      {page > 0 && (
        <button className="outline" onClick={() => turn(page - 1)}>
          <ArrowLeft size={16} />
          Newer
        </button>
      )}
      {more && (
        <button className="outline" onClick={() => turn(page + 1)}>
          Older
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

type ComposeProps = {
  room?: string;
  initialMedium?: Medium;
  initialTitle?: string;
  reply?: Message;
  cancel?: () => void;
  done: (id: string) => void;
};
function Composer({
  room,
  initialMedium = "book",
  initialTitle = "",
  reply,
  cancel,
  done,
}: ComposeProps) {
  const [title, setTitle] = useState(initialTitle),
    [medium, select] = useState<Medium>(initialMedium);
  const [text, setText] = useState(""),
    [spoiler, hide] = useState(false);
  const [busy, lock] = useState(false),
    [error, fail] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !text.trim() || (!room && !title.trim())) return;
    lock(true);
    fail("");
    try {
      const result = await request<{ room: string }>("", {
        kind: "post",
        text: text.trim(),
        spoiler: spoiler || !!reply?.spoiler,
        ...(room
          ? { room, replyTo: reply?.id }
          : { medium, title: title.trim() }),
      });
      setText("");
      hide(false);
      done(result.room);
    } catch (e) {
      fail(failure(e));
    } finally {
      lock(false);
    }
  }
  return (
    <form className="ds-compose" onSubmit={submit}>
      {!room && (
        <>
          <fieldset className="ds-type" disabled={busy}>
            <legend>What are you discussing?</legend>
            {(["book", "movie"] as const).map((m) => (
              <label key={m}>
                <input
                  type="radio"
                  name="medium"
                  checked={m === medium}
                  onChange={() => select(m)}
                />
                {m === "book" ? (
                  <BookOpen size={18} />
                ) : (
                  <Clapperboard size={18} />
                )}
                {typeName(m)}
              </label>
            ))}
          </fieldset>
          <label className="ds-title-input">
            {typeName(medium)} title
            <input
              required
              maxLength={titleLimit}
              placeholder={
                medium === "book"
                  ? "e.g. The Hobbit"
                  : "e.g. The Grand Budapest Hotel"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={busy}
            />
          </label>
          <small>
            Use the title only. If a discussion exists, your message will join
            it.
          </small>
        </>
      )}
      {reply && (
        <div className="ds-replyto">
          <Reply size={17} />
          Replying to @{reply.author.handle}
          <button
            aria-label="Cancel reply"
            type="button"
            className="icon"
            onClick={cancel}
          >
            <X size={17} />
          </button>
        </div>
      )}
      <label className="ds-body">
        {!room && "Your opening thought"}
        <textarea
          aria-label="Message"
          rows={room ? 2 : 4}
          required
          maxLength={messageLimit}
          disabled={busy}
          placeholder={
            reply
              ? "Write a reply…"
              : room
                ? "Share a thought or ask a question…"
                : "What would you like to talk about?"
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="ds-error">
          {error}
        </p>
      )}
      <div className="ds-controls">
        <label>
          <input
            type="checkbox"
            disabled={busy || !!reply?.spoiler}
            checked={!!reply?.spoiler || spoiler}
            onChange={(e) => hide(e.target.checked)}
          />
          Contains spoilers
        </label>
        <button
          type="submit"
          className="primary"
          disabled={busy || !text.trim() || (!room && !title.trim())}
        >
          <Send size={16} />
          {busy ? "Posting…" : reply ? "Post reply" : "Post message"}
        </button>
      </div>
      {(reply?.spoiler || text.length > messageLimit - 100) && (
        <small>
          {reply?.spoiler ? "Replies to spoilers are hidden too. " : ""}
          {text.length > messageLimit - 100 &&
            messageLimit - text.length + " characters left"}
        </small>
      )}
      {!room && (
        <small>Your post will be visible to all signed-in members.</small>
      )}
    </form>
  );
}
function Row({ item, now }: { item: Card; now: number }) {
  return (
    <a className="ds-row" href={"#discuss/" + item.id}>
      <MediaIcon medium={item.medium} />
      <div className="ds-details">
        <div className="ds-meta">
          <b className={item.medium}>{typeName(item.medium)}</b>
          {item.time ? (
            <>
              <span>·</span>
              <span>{age(item.time, now)}</span>
            </>
          ) : null}
        </div>
        <h3>{item.title}</h3>
        {item.count ? (
          <p>
            <strong>@{item.handle}</strong> {item.preview ?? "· Spoiler hidden"}
          </p>
        ) : (
          <p>{promptFor(item)}</p>
        )}
      </div>
      {item.count > 0 ? (
        <span className="ds-count" aria-label={item.count + " messages"}>
          <MessagesSquare size={16} />
          {item.count}
        </span>
      ) : (
        <ChevronRight className="ds-arrow" size={19} />
      )}
    </a>
  );
}
function Lobby({ go }: Props) {
  const [tab, select] = useState("All"),
    [search, filter] = useState(""),
    [page, setPage] = useState(0);
  const [show, open] = useState(false);
  const medium = tab === "Books" ? "book" : tab === "Movies" ? "movie" : "";
  const params = new URLSearchParams({
    medium,
    q: search.trim(),
    mine: tab === "Mine" ? "1" : "0",
    page: String(page),
  });
  const { data, now, error, refresh } = useLive<Directory>(
    "?" + params,
    18000,
    search ? 180 : 0,
  );
  const active = data?.rooms.filter((item) => item.count) ?? [],
    suggestions = data?.rooms.filter((item) => !item.count) ?? [];
  return (
    <>
      <div className="top">
        <h1>Discussions</h1>
      </div>
      <section className="ds-hero">
        <DiscussionPrint />
        <h2>Books &amp; movies</h2>
        <p>Talk about the ending, trade theories or find your next read.</p>
        <button className="primary" onClick={() => open(true)}>
          <Plus size={18} /> Start a discussion
        </button>
      </section>
      <div className="ds-filter">
        <label className="search">
          <Search size={19} />
          <input
            type="search"
            aria-label="Search discussions"
            maxLength={titleLimit}
            placeholder="Search book or movie titles"
            value={search}
            onChange={(e) => {
              filter(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <div className="tabs">
          {["All", "Books", "Movies", "Mine"].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                select(t);
                setPage(0);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      {error && <Retry message={error} retry={refresh} />}
      {data ? (
        <>
          {active.length > 0 && (
            <section className="box ds-list">
              <h2>
                {tab === "Mine" ? "My discussions" : "Latest conversations"}
              </h2>
              {active.map((r) => (
                <Row key={r.id} item={r} now={now} />
              ))}
            </section>
          )}
          {suggestions.length > 0 && (
            <section className="box ds-list">
              <h2>Conversation starters</h2>
              {suggestions.map((r) => (
                <Row key={r.id} item={r} now={now} />
              ))}
            </section>
          )}
          {!data.rooms.length && (
            <section className="box ds-empty">
              <MessagesSquare size={30} />
              <h2>
                {tab === "Mine" && !search
                  ? "No discussions yet"
                  : "No matching discussions"}
              </h2>
              <p>
                {tab === "Mine" && !search
                  ? "When you post or reply, the title will show up here."
                  : "Start a conversation or look for another title."}
              </p>
              <button
                className="outline"
                onClick={() => {
                  filter("");
                  select("All");
                  setPage(0);
                }}
              >
                Browse all titles
              </button>
            </section>
          )}
          <Pages more={data.more} page={page} change={setPage} />
        </>
      ) : (
        !error && <p role="status">Finding discussions…</p>
      )}
      {show && (
        <Modal title="Start a discussion" close={() => open(false)}>
          <Composer
            initialMedium={medium || "book"}
            initialTitle={search}
            done={(id) => go("discuss/" + id)}
          />
        </Modal>
      )}
    </>
  );
}

type EntryProps = {
  msg: Message;
  now: number;
  me: string;
  editor: boolean;
  busy: boolean;
  reply: () => void;
  act: (kind: string, message: Message) => void;
  room: string;
  highlight: boolean;
};
function Entry({
  msg: m,
  now,
  me,
  editor,
  busy,
  reply,
  act,
  room,
  highlight,
}: EntryProps) {
  const [reveal, show] = useState(false);
  const hidden = m.spoiler && !reveal;
  const mine = m.author.id === me;
  const canDelete = mine || editor;
  return (
    <article className={"ds-entry" + (highlight ? " ds-highlight" : "")}>
      <a className="ds-who" href={"#profile/" + m.author.id}>
        <Avatar person={{ ...m.author, bio: "" }} size={37} />
        <div>
          <strong>{m.author.name}</strong>
          <small>
            @{m.author.handle} · {age(m.time, now)}
          </small>
        </div>
      </a>
      <button
        className="icon ds-manage"
        aria-label={canDelete ? "Delete message" : "Report message"}
        title={canDelete ? "Delete message" : "Report message"}
        onClick={() => act(canDelete ? "remove" : "report", m)}
        disabled={busy}
      >
        {canDelete ? <Trash2 size={16} /> : <Flag size={16} />}
      </button>
      {editor && m.reported && (
        <div className="ds-flag">
          <Flag size={15} />
          Reported
          <button disabled={busy} onClick={() => act("dismiss", m)}>
            Dismiss report
          </button>
        </div>
      )}
      {m.replyTo && (
        <a className="ds-quote" href={"#discuss/" + room + "/" + m.replyTo}>
          <Reply size={15} />
          <strong>@{m.parentHandle}</strong>
          <span>{m.parentText ?? "Spoiler hidden"}</span>
        </a>
      )}
      {m.spoiler && (
        <button
          className="ds-spoiler"
          aria-expanded={reveal}
          onClick={() => show(!reveal)}
        >
          {hidden ? <EyeOff size={16} /> : <Eye size={16} />}{" "}
          {hidden ? "Show spoiler" : "Hide spoiler"}
        </button>
      )}
      {!hidden && <p>{m.text}</p>}
      <div className="ds-actions">
        <button
          aria-pressed={m.liked}
          disabled={busy}
          aria-label={(m.liked ? "Unlike" : "Like") + " message"}
          onClick={() => act("like", m)}
        >
          <Heart size={17} fill={m.liked ? "currentColor" : "none"} />
          {m.likes || "Like"}
        </button>
        <button onClick={reply}>
          <Reply size={17} />
          Reply
        </button>
      </div>
    </article>
  );
}
function Thread({
  roomId,
  focus,
  me,
  editor,
  go,
  notify,
}: Props & { roomId: string }) {
  const [page, setPage] = useState(0),
    [reply, setReply] = useState<Message>();
  const [busy, lock] = useState(false),
    [confirm, ask] = useState<{ kind: string; msg: Message }>();
  const [link, setLink] = useState("");
  const composer = useRef<HTMLDivElement>(null);
  const params = new URLSearchParams({ room: roomId, page: String(page) });
  if (focus) params.set("focus", focus);
  const { data, now, error, refresh } = useLive<Conversation>(
    "?" + params,
    page ? 0 : 4500,
  );
  const room = data?.room;
  async function copy() {
    const url = location.origin + "/#discuss/" + roomId;
    try {
      await navigator.clipboard.writeText(url);
      notify("Discussion link copied");
    } catch {
      setLink(url);
    }
  }
  function respond(m: Message) {
    setReply(m);
    composer.current?.scrollIntoView({ block: "center" });
    composer.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }
  async function act(kind: string, msg: Message) {
    if (busy) return;
    if ((kind === "remove" || kind === "report") && !confirm) {
      ask({ kind, msg });
      return;
    }
    ask(undefined);
    lock(true);
    try {
      await request("", {
        kind,
        id: msg.id,
        ...(kind === "like" ? { liked: !msg.liked } : {}),
      });
      if (kind === "report") notify("Sent to the moderator for review");
      if (kind === "remove") {
        if (reply?.id === msg.id) setReply(undefined);
        if (room?.count === 1 && !starters.some((s) => s.id === roomId)) {
          go("discuss");
          return;
        }
        if (page && data?.messages.length === 1) setPage(page - 1);
        if (focus === msg.id) {
          go("discuss/" + roomId);
          return;
        }
      }
      refresh();
    } catch (e) {
      notify(failure(e));
    } finally {
      lock(false);
    }
  }
  const messages = data?.focus
    ? [data.focus, ...data.messages.filter((m) => m.id !== focus)]
    : (data?.messages ?? []);
  return (
    <>
      <div className="top">
        <a href="#discuss" className="icon" aria-label="All discussions">
          <ArrowLeft />
        </a>
        <h1>Discussions</h1>
        {room && (
          <button className="textLink" onClick={copy}>
            <Link2 size={18} />
            Copy link
          </button>
        )}
      </div>
      {link && (
        <input
          readOnly
          aria-label="Discussion link"
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
      {error && <Retry message={error} retry={refresh} />}
      {room && data ? (
        <>
          <section className="box ds-thread">
            <header>
              <MediaIcon medium={room.medium} />
              <div>
                <div className="ds-meta">
                  <b className={room.medium}>{typeName(room.medium)}</b> ·{" "}
                  {room.count} {room.count === 1 ? "message" : "messages"}
                </div>
                <h2>{room.title}</h2>
              </div>
            </header>
            <p className="ds-prompt">{promptFor(room)}</p>
            <div ref={composer}>
              <Composer
                room={roomId}
                reply={reply}
                cancel={() => setReply(undefined)}
                done={() => {
                  setReply(undefined);
                  setPage(0);
                  if (focus) go("discuss/" + roomId);
                  else refresh();
                }}
              />
            </div>
            <small className="ds-note">
              All members can read these posts. Community opinions are
              unverified.
            </small>
          </section>
          {focus && (
            <div className="ds-focus">
              {data.focus ? "Selected message" : "Message unavailable"}
              <a href={"#discuss/" + roomId}>Show latest</a>
            </div>
          )}
          {!!messages.length && (
            <section className="box ds-stream">
              {messages.map((m) => (
                <Entry
                  key={m.id}
                  msg={m}
                  room={roomId}
                  now={now}
                  me={me.id}
                  editor={editor}
                  busy={busy}
                  act={act}
                  reply={() => respond(m)}
                  highlight={focus === m.id}
                />
              ))}
            </section>
          )}
          {!messages.length && (
            <p className="ds-note">Be the first to share a thought.</p>
          )}
          <Pages page={page} more={data.more} change={setPage} />
        </>
      ) : (
        !error && <p role="status">Opening discussion…</p>
      )}
      {confirm && (
        <Modal
          title={
            confirm.kind === "remove" ? "Delete message?" : "Report message?"
          }
          close={() => ask(undefined)}
        >
          <p>
            {confirm.kind === "remove"
              ? "This removes the message for everyone. Other people’s replies will stay."
              : "The Factly moderator will be notified and can review this message."}
          </p>
          <div className="ds-pages">
            <button className="outline" onClick={() => ask(undefined)}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => act(confirm.kind, confirm.msg)}
            >
              {confirm.kind === "remove" ? "Delete" : "Report"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export default function Discussions(props: Props) {
  return props.roomId ? (
    <Thread {...props} roomId={props.roomId} />
  ) : (
    <Lobby {...props} />
  );
}
