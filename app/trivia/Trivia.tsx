"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Globe2,
  KeyRound,
  Link2,
  LockKeyhole,
  LogOut,
  Plus,
  RefreshCw,
  Timer,
  Trophy,
  Users,
  X,
  BookOpen,
} from "lucide-react";
import { topics } from "../model";
import {
  triviaTopics,
  difficulties,
  type Settings,
  groupLimit,
  rounds,
  seconds,
  type Room,
  type Directory,
  type Card,
} from "./types";
import "./trivia.css";

type Props = {
  me: string;
  roomId?: string;
  invite?: string;
  presetBooks?: boolean;
  go: (path: string) => void;
};
const topicIcons: Record<string, string> = {
  ...topics,
  Mixed: "🎲",
  Books: "📚",
};
function summary(s: Settings) {
  return (
    (s.topic === "Mixed" ? "Mixed topics" : s.topic) +
    " · " +
    (s.difficulty === "Mixed" ? "All levels" : s.difficulty)
  );
}
function Picker<T extends string>({
  title,
  choices,
  value,
  onPick,
  icons,
}: {
  title: string;
  choices: readonly T[];
  value: T;
  onPick: (v: T) => void;
  icons?: Record<string, string>;
}) {
  return (
    <fieldset className="tr-picker">
      <legend>{title}</legend>
      <div className={icons ? "tr-subjects" : "tr-levels"}>
        {choices.map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name={title}
              value={choice}
              checked={value === choice}
              onChange={() => onPick(choice)}
            />
            {icons && <span aria-hidden="true">{icons[choice]}</span>}
            {choice}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
type Command = Record<string, unknown>;
async function request(path: string, payload?: Command) {
  const res = await fetch("/api/trivia" + path, {
    cache: "no-store",
    ...(payload
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {}),
  });
  if ([401, 403].includes(res.status)) location.reload();
  const data = (await res.json()) as Room &
    Directory & { error?: string; left?: boolean };
  if (!res.ok) throw new Error(data.error || "Please try again.");
  return data;
}
function message(e: unknown) {
  return e instanceof Error &&
    !(e instanceof TypeError || e instanceof SyntaxError)
    ? e.message
    : "Couldn’t connect. Retrying…";
}
function useRemaining(end: number, offset: number, done: boolean) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(timer);
  }, [done]);
  return Math.max(0, Math.min(seconds, Math.ceil((end - now - offset) / 1000)));
}
function Share({ code }: { code: string }) {
  const [copied, pick] = useState(""),
    [manual, show] = useState("");
  async function copy(link: boolean) {
    const t = link ? location.origin + "/#invite/" + code : code;
    try {
      await navigator.clipboard.writeText(t);
      pick(link ? "Invite link copied" : "Code copied");
      show("");
      setTimeout(() => pick(""), 2200);
    } catch {
      show(t);
    }
  }
  return (
    <div className="tr-share">
      <div>
        <span>Invite code</span>
        <button
          title="Copy code"
          aria-label="Copy invite code"
          onClick={() => copy(false)}
        >
          <code data-code={code}>{code}</code>
          <Copy size={15} />
        </button>
      </div>
      <button className="outline" onClick={() => copy(true)}>
        <Link2 size={17} />
        Copy invite
      </button>
      {copied && <p role="status">{copied}</p>}
      {manual && (
        <input
          aria-label="Your invitation"
          value={manual}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
function Roster({ room: r, me }: { room: Room; me: string }) {
  return (
    <section className="box tr-panel tr-roster">
      <h2>
        {r.stage === 0
          ? "Players"
          : r.stage > rounds
            ? "Final scores"
            : "Scoreboard"}{" "}
        <span>
          {r.players.length} / {groupLimit}
        </span>
      </h2>
      {r.players.map((p, i) => (
        <div key={p.id} className="tr-player">
          {r.stage > 0 && (
            <span className="tr-place">
              {1 + r.players.findIndex((x) => x.score === p.score)}
            </span>
          )}
          <span className="tr-avatar">{p.avatar}</span>
          <div>
            <b>
              {p.name}
              {me === p.id ? " (you)" : ""}
            </b>
            <small>
              @{p.handle}
              {r.host === p.id ? " · Host" : ""}
            </small>
          </div>
          {r.stage === 0 ? (
            i === 0 ? (
              <Crown size={21} />
            ) : (
              <Check size={19} />
            )
          ) : (
            <>
              {r.question && !r.question.reveal && p.answered && (
                <Check aria-label="Answered" size={17} />
              )}
              <strong>
                {p.score} <small>{p.score === 1 ? "pt" : "pts"}</small>
              </strong>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
function Match({
  r,
  busy,
  send,
  offset,
}: {
  r: Room;
  busy: boolean;
  send: (b: Command) => void;
  offset: number;
}) {
  const q = r.question!,
    reveal = q.reveal;
  const answered = r.players.filter((p) => p.answered).length;
  const remaining = useRemaining(q.end, offset, !!reveal);
  const expired = remaining === 0;
  return (
    <section className="box tr-panel tr-match">
      <div className="tr-info">
        <span>
          {topicIcons[q.topic]} {q.topic}
          {q.difficulty && " · " + q.difficulty}
        </span>
        <span>
          {r.stage} of {rounds}
        </span>
        {reveal ? (
          <span>
            <Check size={16} />
            Done
          </span>
        ) : (
          <span className={remaining <= 5 ? "tr-danger" : ""}>
            <Timer size={17} />
            {remaining}s
          </span>
        )}
      </div>
      <div className="tr-progress">
        {Array.from({ length: rounds }, (_, i) => (
          <i className={i < r.stage ? "filled" : ""} key={i} />
        ))}
      </div>
      <h2>{q.prompt}</h2>
      <div className="trivia-options">
        {q.options.map((label, i) => {
          const selected = q.mine === i,
            correct = reveal?.correct === i;
          return (
            <button
              key={i}
              aria-pressed={selected}
              disabled={busy || !!reveal || q.mine != null || expired}
              className={
                correct
                  ? "correct"
                  : selected
                    ? reveal
                      ? "wrong"
                      : "picked"
                    : ""
              }
              onClick={() => send({ kind: "answer", choice: i })}
            >
              <span>{String.fromCharCode(65 + i)}</span>
              {label}
              {(correct || selected) &&
                (reveal && !correct ? <X size={18} /> : <Check size={18} />)}
            </button>
          );
        })}
      </div>
      {reveal ? (
        <div aria-live="polite" className="tr-reveal">
          <strong>
            {q.mine === reveal.correct
              ? "That’s right! +1 point"
              : q.mine === null
                ? "Time’s up!"
                : "Good guess!"}{" "}
            {q.mine !== reveal.correct &&
              "The answer was " +
                String.fromCharCode(65 + reveal.correct) +
                "."}
          </strong>
          <p>{reveal.explanation}</p>
          <a href={reveal.url} target="_blank" rel="noopener noreferrer">
            <BookOpen size={16} />
            {reveal.source}
          </a>
          {r.canAdvance ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() => send({ kind: "next" })}
            >
              {r.stage === rounds ? "See results" : "Next question"}
            </button>
          ) : (
            <small>Waiting for the host to continue…</small>
          )}
        </div>
      ) : (
        <p className="tr-status" aria-live="polite">
          {q.mine !== null
            ? "Answer locked in. "
            : expired
              ? "Checking results… "
              : "Choose one answer. "}
          {answered} of {r.players.length} answered
        </p>
      )}
    </section>
  );
}
function GroupRow({
  card: c,
  mine,
  disabled,
  visit,
}: {
  card: Card;
  mine: boolean;
  disabled: boolean;
  visit: () => void;
}) {
  return (
    <button disabled={disabled} className="tr-card" onClick={visit}>
      <span className="tr-avatar">
        {c.listed ? <Globe2 size={22} /> : <LockKeyhole size={20} />}
      </span>
      <span>
        <b>{c.name}</b>
        <small className="tr-settings">{summary(c)}</small>
        <small>
          {c.size} {c.size === 1 ? "player" : "players"} ·{" "}
          {c.stage === 0
            ? "In lobby"
            : c.stage > rounds
              ? "Game over"
              : "Playing"}
          {c.host ? " · You host" : ""}
        </small>
      </span>
      <strong>{mine ? "Open" : "Join"}</strong>
    </button>
  );
}
export default function Trivia({ me, roomId, invite, presetBooks, go }: Props) {
  const [r, group] = useState<Room | null>(null),
    [directory, show] = useState<Directory | null>(null);
  const [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [fault, offline] = useState("");
  const [form, edit] = useState(invite ? "join" : presetBooks ? "create" : ""),
    [confirm, ask] = useState(false);
  const [topic, setTopic] = useState<Settings["topic"]>(
    presetBooks ? "Books" : "Mixed",
  );
  const [difficulty, setDifficulty] = useState<Settings["difficulty"]>("Mixed");
  const [name, setName] = useState(""),
    [code, setCode] = useState(invite ?? ""),
    [listed, list] = useState(false);
  const pending = useRef(false),
    version = useRef(0),
    lastStage = useRef("");
  const [offset, setOffset] = useState(0);
  const apply = useCallback(
    (data: Room & Directory) => {
      if (roomId) {
        setOffset(data.serverTime - Date.now());
        const stage = data.round + "/" + data.stage;
        if (lastStage.current !== stage) {
          lastStage.current = stage;
          fail("");
        }
        group(data);
      } else show(data);
      offline("");
    },
    [roomId],
  );
  const load = useCallback(async () => {
    if (pending.current || document.hidden) return;
    const seq = ++version.current;
    try {
      const data = await request(
        roomId ? "?id=" + encodeURIComponent(roomId) : "",
      );
      if (seq === version.current) apply(data);
    } catch (e) {
      if (seq === version.current) offline(message(e));
    }
  }, [roomId, apply]);
  const interval = roomId ? (r?.stage === rounds + 1 ? 2800 : 1500) : 12000;
  useEffect(() => {
    const requestVersion = version;
    let ended = false,
      task: ReturnType<typeof setTimeout>;
    async function poll() {
      await load();
      if (!ended) task = setTimeout(poll, interval);
    }
    void poll();
    document.addEventListener("visibilitychange", load);
    return () => {
      ended = true;
      clearTimeout(task);
      requestVersion.current++;
      document.removeEventListener("visibilitychange", load);
    };
  }, [load, interval]);
  useEffect(() => {
    if (r?.stage) window.scrollTo(0, 0);
  }, [r?.stage, r?.round]);
  async function send(payload: Command) {
    if (pending.current) return;
    version.current++;
    pending.current = true;
    lock(true);
    fail("");
    let retry = false;
    try {
      const result = await request("", {
        ...(r ? { id: r.id, stage: r.stage, round: r.round } : {}),
        ...payload,
      });
      if (result.left) go("trivia");
      else if (!r) go("trivia/" + result.id);
      else apply(result);
    } catch (e) {
      fail(message(e));
      retry = true;
    } finally {
      pending.current = false;
      lock(false);
      if (retry) void load();
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void send(
      form === "create"
        ? { kind: "create", name, listed, topic, difficulty }
        : { kind: "join", code },
    );
  }
  function cancel() {
    edit("");
    fail("");
    if (invite || presetBooks) go("trivia");
  }
  const winners =
    r?.players.filter((p) => p.score === r.players[0].score) ?? [];
  const solo = r?.players.length === 1;
  return (
    <>
      <div className="top tr-top">
        {(roomId || invite) && (
          <button
            aria-label="All trivia groups"
            className="icon"
            onClick={() => go("trivia")}
          >
            <ArrowLeft />
          </button>
        )}
        <h1>{r ? r.name : "Trivia"}</h1>
        <button
          aria-label="Refresh trivia"
          title="Refresh trivia"
          className="icon"
          disabled={busy}
          onClick={load}
        >
          <RefreshCw size={19} />
        </button>
      </div>
      <div className="tr-space">
        {(fault || error) && (
          <p className="tr-error" role="alert">
            {error || fault}
          </p>
        )}
        {roomId ? (
          r ? (
            <>
              {r.question ? (
                <Match
                  r={r}
                  key={r.round + "/" + r.stage}
                  busy={busy}
                  send={send}
                  offset={offset}
                />
              ) : (
                <>
                  <section className="tr-hero">
                    <div className="tr-kicker">
                      {r.stage === 0 ? (
                        r.listed ? (
                          <>
                            <Globe2 />
                            Open group
                          </>
                        ) : (
                          <>
                            <LockKeyhole />
                            Invite only
                          </>
                        )
                      ) : (
                        <>
                          <Trophy />
                          Game over
                        </>
                      )}
                    </div>
                    <h2>
                      {r.stage === 0
                        ? "Ready to play?"
                        : solo
                          ? "You got " + r.players[0].score + " out of 5!"
                          : winners.length > 1
                            ? "It’s a tie!"
                            : winners[0]?.id === me
                              ? "You win!"
                              : winners[0]?.name + " wins!"}
                    </h2>
                    <p>
                      {r.stage === 0
                        ? "Five questions. Thirty seconds each. One point for every correct answer."
                        : solo
                          ? "Invite friends for a rematch."
                          : winners.length > 1
                            ? "Shared first place with " +
                              winners[0].score +
                              " points."
                            : "That’s all five. Ready for a rematch?"}
                    </p>
                    <img src="/trivia-trophy.svg" alt="" />
                  </section>
                  <section className="box tr-panel tr-ready">
                    <div className="tr-rules">
                      <span aria-hidden="true">{topicIcons[r.topic]}</span>
                      {summary(r)}
                    </div>
                    <Share code={r.code} />
                    {r.canStart ? (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => send({ kind: "start" })}
                      >
                        <Trophy size={18} />
                        {r.stage === 0 ? "Start game" : "Play again"}
                      </button>
                    ) : (
                      <p className="tr-status" role="status">
                        Waiting for the host to start…
                      </p>
                    )}
                    {r.canStart && (
                      <small>
                        {solo ? "Play solo or wait for friends. " : ""}New
                        players can join between games.
                      </small>
                    )}
                  </section>
                </>
              )}
              <Roster room={r} me={me} />
              {confirm ? (
                <div className="box tr-panel tr-confirm">
                  <p>
                    {solo
                      ? "Leaving will close this group."
                      : r.host === me
                        ? "The next player will become host. Your score will be removed."
                        : "Leave the group and remove your score?"}
                  </p>
                  <div className="tr-buttons">
                    <button className="outline" onClick={() => ask(false)}>
                      Stay
                    </button>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => send({ kind: "leave" })}
                    >
                      Leave group
                    </button>
                  </div>
                </div>
              ) : (
                <button className="tr-exit" onClick={() => ask(true)}>
                  <LogOut size={16} />
                  Leave group
                </button>
              )}
            </>
          ) : (
            !fault && <p role="status">Opening group…</p>
          )
        ) : (
          <>
            {form ? (
              <form onSubmit={submit} className="box tr-panel tr-form">
                <div>
                  <h2>
                    {form === "create" ? "Create a group" : "Join a group"}
                  </h2>
                  <button
                    className="icon"
                    type="button"
                    aria-label="Cancel"
                    onClick={cancel}
                  >
                    <X size={19} />
                  </button>
                </div>
                {form === "create" ? (
                  <>
                    <label>
                      Group name
                      <input
                        autoFocus
                        required
                        minLength={2}
                        maxLength={36}
                        autoComplete="off"
                        value={name}
                        placeholder="Friday night trivia"
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>
                    <Picker
                      title="Topic"
                      choices={triviaTopics}
                      icons={topicIcons}
                      value={topic}
                      onPick={setTopic}
                    />
                    <Picker
                      title="Difficulty"
                      choices={difficulties}
                      value={difficulty}
                      onPick={setDifficulty}
                    />
                    <label className="tr-switch">
                      <input
                        type="checkbox"
                        checked={listed}
                        onChange={(e) => list(e.target.checked)}
                      />
                      List in open groups
                    </label>
                    <small>
                      {listed
                        ? "Any signed-in member can find and join this group."
                        : "Only people with your invite link or code can join."}
                    </small>
                  </>
                ) : (
                  <>
                    <label>
                      Invite code
                      <input
                        autoFocus
                        autoCapitalize="characters"
                        value={code}
                        placeholder="8-character code"
                        autoComplete="off"
                        required
                        maxLength={12}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                      />
                    </label>
                    <small>Get the code from someone in the group.</small>
                  </>
                )}
                <button
                  className="primary"
                  disabled={
                    busy ||
                    (form === "create"
                      ? name.trim().length < 2
                      : code.replace(/[\s-]/g, "").length !== 8)
                  }
                >
                  {form === "create" ? "Create group" : "Join group"}
                </button>
              </form>
            ) : (
              <section className="tr-hero">
                <div className="tr-kicker">
                  <Trophy />
                  Group trivia
                </div>
                <h2>Who knows more?</h2>
                <p>
                  Pick a topic and difficulty. Play five questions with friends
                  and see the source for every answer.
                </p>
                <img src="/trivia-trophy.svg" alt="" />
                <div className="tr-buttons">
                  <button
                    className="primary"
                    onClick={() => {
                      edit("create");
                      fail("");
                    }}
                  >
                    <Plus size={19} />
                    Create group
                  </button>
                  <button
                    className="outline"
                    onClick={() => {
                      edit("join");
                      fail("");
                    }}
                  >
                    <KeyRound size={18} />
                    Join group
                  </button>
                </div>
              </section>
            )}
            {directory ? (
              <>
                {!!directory.mine.length && (
                  <section className="box tr-panel">
                    <h2>My groups</h2>
                    {directory.mine.map((c) => (
                      <GroupRow
                        key={c.id}
                        card={c}
                        mine
                        disabled={busy}
                        visit={() => go("trivia/" + c.id)}
                      />
                    ))}
                  </section>
                )}
                <section className="box tr-panel">
                  <h2>Open groups</h2>
                  {directory.open.length ? (
                    directory.open.map((c) => (
                      <GroupRow
                        key={c.id}
                        card={c}
                        mine={false}
                        disabled={busy}
                        visit={() => send({ kind: "join", id: c.id })}
                      />
                    ))
                  ) : (
                    <div className="tr-empty">
                      <Users size={27} />
                      <div>
                        <b>No open groups right now</b>
                        <p>
                          Create one and turn on “List in open groups” to
                          welcome other players.
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              </>
            ) : (
              !fault && <p role="status">Finding groups…</p>
            )}
          </>
        )}
      </div>
    </>
  );
}
