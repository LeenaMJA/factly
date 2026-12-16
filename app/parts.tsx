"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  Check,
  Zap,
  BadgeCheck,
  BookOpen,
  Smartphone,
  Share,
  ShieldCheck,
  Link,
  ChevronDown,
} from "lucide-react";
import { avatars, topics, type Fact, type Person } from "./model";

export const cx = (...args: (string | false | undefined)[]) =>
  args.filter(Boolean).join(" ");
export function age(time: number, now: number) {
  const d = Math.max(0, Math.floor((now - time) / 60000));
  if (!d) return "now";
  if (d < 60) return d + "m";
  if (d < 1440) return Math.floor(d / 60) + "h";
  if (d < 10080) return Math.floor(d / 1440) + "d";
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
export function Avatar({
  person,
  size = 42,
}: {
  person?: Person;
  size?: number;
}) {
  return (
    <span
      className={cx("avatar", person?.avatar.startsWith("/") && "portrait")}
      style={{ width: size, height: size, fontSize: size * 0.57 }}
    >
      {person?.avatar.startsWith("/") ? (
        <img src={person.avatar} alt="" />
      ) : (
        person?.avatar || "🌱"
      )}
    </span>
  );
}
export function Brand() {
  return (
    <a className="brand" href="#home">
      <img src="/favicon.svg" alt="" width="44" height="44" />
      <span>Factly</span>
    </a>
  );
}
export function Modal({
  children,
  title,
  close,
  wide = false,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inDialog">
        <div className="dialogTitle">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const questions: [number, string, boolean][] = [
  [11, "Bananas are berries, but strawberries aren’t.", true],
  [5, "Sea otters have pockets under their arms.", true],
  [17, "Sunsets on Mars can appear blue.", true],
  [1, "Venus spins faster than Earth.", false],
  [9, "The Moon gets closer to Earth every year.", false],
  [3, "A single cloud can hold a million pounds of water.", true],
  [8, "The largest waterfall on Earth is underwater.", true],
  [15, "Hummingbirds can fly backward.", true],
  [13, "Everest is the peak farthest from Earth’s center.", false],
  [16, "The drier a popcorn kernel is, the better it pops.", false],
  [4, "Vanilla beans grow on orchids.", true],
  [14, "Ice is denser than liquid water.", false],
  [0, "Octopuses have red blood.", false],
  [7, "Clocks tick slightly faster at higher elevations.", true],
  [2, "A complaint about copper survives from 1750 BCE.", true],
  [6, "The peak in The Great Wave is Mount Fuji.", true],
  [12, "The piano piece 4′33″ starts with a loud chord.", false],
  [10, "An Ohio couple once mailed their baby for 15 cents.", true],
];
export function Quiz({
  now,
  posts,
  me,
}: {
  now: number;
  posts: Fact[];
  me: string;
}) {
  const day = Math.floor(now / 86400000);
  const available = questions.filter(([i]) =>
    posts.some((p) => p.id === "fact" + (i + 1)),
  );
  const key = "factly-quiz-" + me + "-" + day;
  const [answer, setAnswer] = useState("");
  useEffect(() => {
    try {
      setAnswer(localStorage.getItem(key) || "");
    } catch {}
  }, [key]);
  if (!available.length) return null;
  const daysSinceLaunch = day - Math.floor(Date.UTC(2026, 11, 15) / 86400000);
  const [index, prompt, correct] =
    available[
      ((daysSinceLaunch % available.length) + available.length) %
        available.length
    ];
  const fact = posts.find((p) => p.id === "fact" + (index + 1))!;
  function guess(value: string) {
    setAnswer(value);
    try {
      localStorage.setItem(key, value);
    } catch {}
  }
  return (
    <section className="quiz box">
      <div className="quizHeading">
        <Zap className="zap" size={18} fill="currentColor" />
        Daily quiz
      </div>
      <img className="bulb" alt="" src="/quiz-bird.svg" />
      <p>{prompt}</p>
      {!answer ? (
        <div className="choices">
          <button onClick={() => guess("true")}>True</button>
          <button onClick={() => guess("false")}>False</button>
        </div>
      ) : (
        <div className="feedback" aria-live="polite">
          <strong>
            {answer === String(correct)
              ? "You got it!"
              : "It’s " + String(correct) + "."}
          </strong>{" "}
          {fact.text}{" "}
          <a target="_blank" rel="noopener noreferrer" href={fact.url}>
            {fact.source}
          </a>
        </div>
      )}
    </section>
  );
}
export type Send = (
  payload: Record<string, unknown>,
  message?: string,
) => Promise<boolean>;
type FormProps = { send: Send; close: () => void; busy: boolean };
export function Compose({
  send,
  close,
  busy,
  person,
  retry,
}: { person: Person; retry?: Fact } & FormProps) {
  const [text, setText] = useState(retry?.text || "");
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        if (
          await send(
            { ...data, text, kind: "submit" },
            "Sent for review. Track it in your profile.",
          )
        )
          close();
      }}
    >
      <div className="personRow composeAuthor">
        <Avatar person={person} />
        <div>
          <strong>{person.name}</strong>
          <div className="muted">@{person.handle}</div>
        </div>
      </div>
      <label className="withCount">
        <textarea
          autoFocus
          value={text}
          minLength={15}
          maxLength={400}
          required
          onChange={(e) => setText(e.target.value)}
          placeholder="What’s a fact you can’t stop telling people?"
          aria-label="Your fact"
          rows={4}
        />
        <span>{text.length}/400</span>
      </label>
      <label>
        Topic
        <span className="field">
          <select name="topic" required defaultValue={retry?.topic || ""}>
            <option value="" disabled>
              Choose a topic
            </option>
            {Object.keys(topics).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <ChevronDown size={18} />
        </span>
      </label>
      <label>
        Source link
        <span className="field start">
          <Link size={18} />
          <input
            type="url"
            placeholder="https://"
            name="url"
            autoComplete="url"
            required
            defaultValue={retry?.url}
            pattern="https://.+"
            maxLength={1000}
          />
        </span>
      </label>
      <div className="note">
        <ShieldCheck size={22} />A reviewer checks your claim against the
        original source before it appears in the feed.
      </div>
      <button className="primary" disabled={busy || text.trim().length < 15}>
        Submit for review
      </button>
    </form>
  );
}
export function Edit({
  person,
  send,
  close,
  busy,
}: { person: Person } & FormProps) {
  const [avatar, pick] = useState(person.avatar);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await send(
            {
              kind: "profile",
              avatar,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            },
            "Profile updated",
          )
        )
          close();
      }}
    >
      <div>
        <h3>Avatar</h3>
        <div className="picks">
          {avatars.map((a) => (
            <button
              type="button"
              key={a}
              aria-pressed={a === avatar}
              onClick={() => pick(a)}
            >
              {a}
            </button>
          ))}
        </div>
      </div>
      <label>
        Name
        <input name="name" defaultValue={person.name} maxLength={32} required />
      </label>
      <label>
        Handle
        <input
          name="handle"
          autoCapitalize="off"
          autoCorrect="off"
          defaultValue={person.handle}
          minLength={3}
          maxLength={20}
          pattern="[a-zA-Z0-9_]+"
          required
        />
      </label>
      <label>
        Bio
        <textarea
          name="bio"
          defaultValue={person.bio}
          maxLength={160}
          rows={3}
          placeholder="What makes you curious?"
        />
      </label>
      <button className="primary" disabled={busy}>
        Save changes
      </button>
    </form>
  );
}
export function Review({
  post,
  send,
  busy,
  close,
}: { post: Fact } & FormProps) {
  const [opened, setOpened] = useState(false),
    [confirmed, check] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const approve =
          (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
          "publish";
        if (
          await send(
            {
              kind: "review",
              target: post.id,
              approve,
              checked: opened && confirmed,
              note: data.get("note"),
            },
            approve ? "Fact published" : "Returned to author",
          )
        )
          close();
      }}
    >
      <p>{post.text}</p>
      <a
        className="sourceLink"
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setOpened(true)}
      >
        <BookOpen size={18} />
        {post.url}
      </a>
      <label className="confirm">
        <input
          type="checkbox"
          disabled={!opened}
          checked={confirmed}
          onChange={(e) => check(e.target.checked)}
        />
        I opened the source, checked its credibility and verified every claim in
        this post.
      </label>
      <label>
        Review note
        <textarea
          name="note"
          minLength={8}
          maxLength={300}
          rows={3}
          required
          placeholder="Add useful context for readers or explain what the author needs to change."
        />
      </label>
      <div className="buttonrow">
        <button className="outline" value="return" disabled={busy}>
          Send back
        </button>
        <button
          className="primary"
          value="publish"
          disabled={busy || !confirmed}
        >
          <Check size={18} />
          Publish fact
        </button>
      </div>
    </form>
  );
}
export function Source({ post }: { post: Fact }) {
  return (
    <div className="stack">
      <div className="note verified">
        <BadgeCheck size={23} fill="currentColor" />
        Fact-checked against {post.source}
      </div>
      <p>{post.text}</p>
      <div>
        <h3>More context</h3>
        <p>{post.note}</p>
      </div>
      <a
        className="sourceLink"
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookOpen size={20} />
        {post.title}
      </a>
      {post.photo && (
        <a
          className="credit"
          href={post.photo.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Image by {post.photo.credit}
        </a>
      )}
    </div>
  );
}
export function Install({ prompt }: { prompt?: () => void }) {
  return (
    <div className="stack">
      <div className="note">
        <Smartphone size={24} />
        Install Factly from your browser to launch it from your home screen or
        desktop.
      </div>
      {prompt && (
        <button className="primary" onClick={prompt}>
          Install Factly
        </button>
      )}
      <h3>iPhone & iPad</h3>
      <p>
        Open Factly in Safari. Tap Share <Share size={17} />, choose{" "}
        <b>Add to Home Screen</b>, turn on <b>Open as Web App</b> if shown, then
        tap Add.
      </p>
      <h3>Android</h3>
      <p>
        Open in Chrome, tap the three dots, and choose <b>Add to Home screen</b>{" "}
        or <b>Install app</b>.
      </p>
      <h3>Computer</h3>
      <p>
        Choose the install icon in Chrome’s address bar or <b>Add to Dock</b>{" "}
        from Safari’s File menu.
      </p>
    </div>
  );
}
