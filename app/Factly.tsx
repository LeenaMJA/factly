"use client";
import TopicInk from "./TopicInk";
import Edition from "./appearance/Edition";
import Customizer from "./appearance/Customizer";
import type { Appearance } from "./appearance/settings";
import Discussions from "./discuss/Discussions";
import Books from "./books/Books";
import Trivia from "./trivia/Trivia";
import Interests, { personalize } from "./Interests";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChartNoAxesCombined,
  House,
  Trophy,
  Compass,
  Bell,
  Bookmark,
  CircleUserRound,
  Plus,
  Search,
  Heart,
  MessageCircle,
  MessagesSquare,
  Repeat2,
  Share,
  CircleEllipsis,
  Ellipsis,
  Check,
  BadgeCheck,
  Link2,
  SlidersHorizontal,
  Zap as ZapIcon,
  Shuffle,
  Smartphone,
  ArrowLeft,
  ShieldCheck,
  Flag,
  Trash2,
  Copy,
  X,
  LogOut,
  UserPlus,
  UserMinus,
  BookOpen,
  ChevronRight,
  Send,
  Settings2,
  Palette,
  Menu,
  Dices,
} from "lucide-react";
import {
  Avatar,
  Brand,
  Quiz,
  Modal,
  Compose,
  Edit,
  Review,
  Source,
  Install,
  age,
  cx,
  type Send as SendAction,
} from "./parts";
import {
  topics,
  signIn,
  signOut,
  type Feed,
  type Fact,
  type Person,
} from "./model";

type Popup = {
  type: string;
  post?: Fact;
  person?: Person;
  appearance?: Appearance;
};
type AppInstallEvent = Event & { prompt: () => Promise<void> };
const nav = [
  ["home", "Home", House],
  ["explore", "Explore", Compass],
  ["trivia", "Trivia", Trophy],
  ["books", "Books", BookOpen],
  ["discuss", "Discussions", MessagesSquare],
  ["notifications", "Notifications", Bell],
] as const;
const titles: Record<string, string> = {
  submit: "Share a fact",
  edit: "Edit profile",
  source: "Behind the fact",
  challenge: "Suggest a correction",
  review: "Check this fact",
  install: "Get the app",
  sign: "Join Factly",
  filter: "Feed preferences",
  about: "About Factly",
  share: "Share this fact",
  options: "Fact options",
  account: "Your account",
  menu: "Menu",
  remove: "Remove this fact?",
  quiz: "Today’s challenge",
  followers: "Followers",
  following: "Following",
};
const empty = "No facts here yet.";
export default function Factly({
  initial,
  now,
}: {
  initial: Feed;
  now: number;
}) {
  const [route, setRoute] = useState("home");
  const [data, setData] = useState(initial);
  useEffect(() => {
    let sent = -1;
    function opened() {
      const day = Math.floor(Date.now() / 86400000);
      if (document.visibilityState !== "visible" || sent === day) return;
      sent = day;
      fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "visit" }),
      }).catch(() => {
        sent = -1;
      });
    }
    opened();
    document.addEventListener("visibilitychange", opened);
    return () => document.removeEventListener("visibilitychange", opened);
  }, []);
  const [firstAnswer, setFirstAnswer] = useState<string>();
  const interests = data.interests;
  const [retake, setRetake] = useState(false);
  const quizActive = retake || (interests === null && route === "home");
  function editInterests() {
    close();
    setRetake(true);
    window.scrollTo(0, 0);
  }
  async function saveInterests(picks: string[], first?: string) {
    if (!(await send({ kind: "interests", interests: picks }))) return;
    setRetake(false);
    setFirstAnswer(first);
    setTab("For you");
    setFilter("");
    setPhotos(false);
    setError("");
    if (
      route !== "home" &&
      route !== "books" &&
      !route.startsWith("discuss") &&
      !route.startsWith("invite/") &&
      !route.startsWith("trivia")
    )
      go("home");
    window.scrollTo(0, 0);
  }

  const [clock, setClock] = useState(now);
  const [popup, pop] = useState<Popup | null>(null);
  const look = popup?.appearance ?? data.appearance;
  const [tab, setTab] = useState("For you");
  const [profileTab, setProfileTab] = useState("Facts");
  const [filter, setFilter] = useState("");
  const [photos, setPhotos] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [returnTo, setReturnTo] = useState("");
  const [toast, notice] = useState("");
  const [error, setError] = useState("");
  const [installPrompt, setInstall] = useState<AppInstallEvent>();
  const toasting = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequence = useRef(0),
    pending = useRef(false);
  const [view, id] = route.split("/");
  const people = data.people;
  const who = (key: string) => people.find((u) => u.id === key)!;
  const me = who(data.me);
  const actions = data.actions;
  const posts = data.posts.filter(
    (p) => p.status === "published" && !data.hidden.includes(p.id),
  );
  const comments = data.comments;
  const current = posts.find((p) => p.id === id);
  const needsReview = data.posts.filter((p) => p.status === "pending");
  const open = (type: string, post?: Fact, person?: Person) => {
    setError("");
    pop({ type, post, person });
  };
  const auth = (type: string, post?: Fact) =>
    me ? open(type, post) : open("sign");
  const close = () => {
    pop(null);
    setError("");
  };
  const go = (path: string) => {
    close();
    if (location.hash === "#" + path) {
      setRoute(path);
      window.scrollTo(0, 0);
    } else location.hash = path;
  };
  const back = () => {
    if (window.history.state?.factly) history.back();
    else go("home");
  };
  const notify = (msg: string) => {
    notice(msg);
    if (toasting.current) clearTimeout(toasting.current);
    toasting.current = setTimeout(() => notice(""), 3100);
  };
  const send: SendAction = async (payload, message) => {
    if (!me) {
      open("sign");
      return false;
    }
    if (pending.current) return false;
    setError("");
    pending.current = true;
    setBusy(true);
    ++sequence.current;
    const before = data;
    if (typeof payload.active === "boolean") {
      const entry = {
        kind: String(payload.kind),
        user: data.me,
        target: String(payload.target),
        time: Date.now(),
      };
      setData({
        ...data,
        actions: payload.active
          ? [...data.actions, entry]
          : data.actions.filter(
              (a) =>
                a.user !== entry.user ||
                a.target !== entry.target ||
                a.kind !== entry.kind,
            ),
      });
    }
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401 || res.status === 403) {
        location.reload();
        return false;
      }
      const value = (await res.json()) as Feed & { error?: string };
      if (!res.ok) throw new Error(value.error);
      setData(value);
      setClock(Date.now());
      if (message) notify(message);
      return true;
    } catch (e) {
      const msg =
        e instanceof Error &&
        !(e instanceof SyntaxError) &&
        !(e instanceof TypeError)
          ? e.message
          : "Couldn’t save. Check your connection and try again.";
      setData(before);
      setError(msg);
      notify(msg);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  useEffect(() => {
    const navigate = (e?: Event) => {
      const path = location.hash.slice(1) || "home";
      if (e && !history.state?.factly)
        history.replaceState({ ...(history.state || {}), factly: true }, "");
      setReturnTo(location.pathname + location.hash);
      setRoute(path);
      setRetake(false);
      setProfileTab(path === "profile/submissions" ? "Submissions" : "Facts");
      setQuery("");
      pop(null);
      setError("");
      window.scrollTo(0, 0);
    };
    const refresh = async () => {
      if (pending.current || document.hidden) return;
      const check = ++sequence.current;
      setClock(Date.now());
      try {
        const res = await fetch("/api/social", { cache: "no-store" });
        if (res.status === 401 || res.status === 403) {
          location.reload();
          return;
        }
        if (res.ok) {
          const fresh = (await res.json()) as Feed;
          if (sequence.current === check) setData(fresh);
        }
      } catch {}
    };
    const install = (e: Event) => {
      e.preventDefault();
      setInstall(e as AppInstallEvent);
    };
    navigate();
    window.addEventListener("hashchange", navigate);
    window.addEventListener("beforeinstallprompt", install);
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 45000);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      clearInterval(timer);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("beforeinstallprompt", install);
    };
  }, []);
  useEffect(() => {
    if (view === "notifications" && me) void send({ kind: "seen" });
  }, [view]);
  const has = (kind: string, target: string, user = data.me) =>
    actions.some(
      (a) => a.kind === kind && a.target === target && a.user === user,
    );
  const count = (kind: string, target: string) =>
    actions.filter((a) => a.kind === kind && a.target === target).length;
  const toggle = (kind: string, target: string) => {
    const active = !has(kind, target);
    void send(
      { kind, target, active },
      kind === "save"
        ? active
          ? "Saved to bookmarks"
          : "Bookmark removed"
        : kind === "repost"
          ? active
            ? "Reposted to your profile"
            : "Repost removed"
          : undefined,
    );
  };
  const profile = (u: Person) => go("profile/" + u.id);
  const random = () => {
    const options = posts.filter((p) => p.id !== id);
    if (options.length)
      go("fact/" + options[Math.floor(Math.random() * options.length)].id);
  };
  const follow = (u: Person) =>
    u.id !== data.me && (
      <button
        disabled={busy}
        className={cx("follow", has("follow", u.id) && "followed")}
        onClick={() => toggle("follow", u.id)}
      >
        {has("follow", u.id) ? "Following" : "Follow"}
      </button>
    );
  const personRow = (u: Person, action = true) => (
    <div className="personRow" key={u.id}>
      <button className="nameLink" onClick={() => profile(u)}>
        <Avatar person={u} size={40} />
        <span className="personName">
          <strong>{u.name}</strong>
          <span className="muted">@{u.handle}</span>
        </span>
      </button>
      {action && follow(u)}
    </div>
  );
  const postUrl = (p: Fact) => location.origin + "/#fact/" + p.id;
  async function copy(p: Fact) {
    try {
      await navigator.clipboard.writeText(postUrl(p));
      close();
      notify("Link copied");
    } catch {
      open("share", p);
    }
  }
  async function share(p: Fact) {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Factly",
          text: p.text,
          url: postUrl(p),
        });
      } catch (e) {
        if ((e as Error).name !== "AbortError") open("share", p);
      }
    } else open("share", p);
  }
  function card(p: Fact, detail = false) {
    const u = who(p.author);
    const liked = has("like", p.id),
      saved = has("save", p.id),
      reposted = has("repost", p.id);
    const repostBy =
      view === "home" && tab === "Following" && !has("follow", p.author)
        ? actions.find(
            (a) =>
              a.kind === "repost" && a.target === p.id && has("follow", a.user),
          )?.user
        : undefined;
    const replies = comments.filter((c) => c.target === p.id);
    const read = () => go("fact/" + p.id);
    return (
      <article className="box post" key={p.id}>
        {repostBy && (
          <button onClick={() => profile(who(repostBy))} className="repostBy">
            <Repeat2 size={17} />
            {who(repostBy)?.name} reposted
          </button>
        )}
        <div className="postHeader">
          <button className="nameLink" onClick={() => profile(u)}>
            <Avatar person={u} size={44} />
            <span className="byline">
              <strong>{u.name}</strong>
              <span className="muted">@{u.handle}</span>
            </span>
          </button>
          <span className="time">· {age(p.time, clock)}</span>
          <button
            className={"topic " + p.topic}
            onClick={() => go("topic/" + p.topic)}
          >
            <TopicInk name={p.topic} size={19} /> {p.topic}
          </button>
          <button
            className="icon options"
            aria-label="Fact options"
            onClick={() => open("options", p)}
          >
            <Ellipsis size={22} />
          </button>
        </div>
        <div
          className={
            "postStory" +
            (!detail && p.photo && look.pictures === "small"
              ? " thumbnail"
              : "")
          }
        >
          {detail ? (
            <p className="factText">{p.text}</p>
          ) : (
            <button className="factText" onClick={read}>
              {p.text}
            </button>
          )}
          {p.photo && (detail || look.pictures !== "hidden") && (
            <button
              className={"photo " + p.id}
              aria-label="View full image"
              onClick={() => open("photo", p)}
            >
              <img
                src={p.photo.image}
                alt={p.photo.alt}
                loading={p.id === "fact1" || detail ? "eager" : "lazy"}
              />
            </button>
          )}
        </div>
        <div className="proof">
          <button className="verified" onClick={() => open("source", p)}>
            <BadgeCheck size={18} fill="currentColor" />
            Fact-checked
          </button>
          <span className="dot">·</span>
          <a target="_blank" rel="noopener noreferrer" href={p.url}>
            <Link2 size={16} />
            <span>{p.source}</span>
          </a>
        </div>
        <div className="actions">
          <button
            aria-label={liked ? "Unlike" : "Like"}
            aria-pressed={liked}
            className="like"
            onClick={() => toggle("like", p.id)}
          >
            <Heart fill={liked ? "currentColor" : "none"} />
            {count("like", p.id)}
          </button>
          <button
            aria-label="Comments"
            onClick={() =>
              detail
                ? document
                    .querySelector<HTMLTextAreaElement>("#reply")
                    ?.focus() ||
                  (!me && open("sign"))
                : read()
            }
          >
            <MessageCircle />
            {replies.length}
          </button>
          <button
            aria-label={reposted ? "Undo repost" : "Repost"}
            aria-pressed={reposted}
            className="repeat"
            onClick={() => toggle("repost", p.id)}
          >
            <Repeat2 size={23} />
            {count("repost", p.id)}
          </button>
          <button
            aria-label={saved ? "Remove bookmark" : "Bookmark"}
            aria-pressed={saved}
            className="bookmark"
            onClick={() => toggle("save", p.id)}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} />
          </button>
          <button aria-label="Share" onClick={() => share(p)}>
            <Share />
          </button>
        </div>
      </article>
    );
  }
  const listing = (ps: Fact[], msg = empty) =>
    ps.length ? ps.map((p) => card(p)) : <div className="box empty">{msg}</div>;
  function conversation(p: Fact) {
    const replies = comments.filter((c) => c.target === p.id);
    return (
      <>
        {card(p, true)}
        <section className="box thread">
          <h2>Comments · {replies.length}</h2>
          <div className="muted">
            Community discussion is separate from the fact check.
          </div>
          {me ? (
            <form
              className="reply"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const text = String(new FormData(form).get("text"));
                if (
                  text.trim() &&
                  (await send(
                    { kind: "comment", target: p.id, text },
                    "Comment posted",
                  ))
                )
                  form.reset();
              }}
            >
              <Avatar person={me} size={36} />
              <textarea
                name="text"
                id="reply"
                rows={2}
                required
                maxLength={480}
                placeholder="Join the conversation…"
                aria-label="Comment"
              />
              <button
                className="primary"
                aria-label="Post comment"
                disabled={busy}
              >
                <Send size={19} />
              </button>
            </form>
          ) : (
            <a href={signIn} target="_top" className="primary">
              Sign in to comment
            </a>
          )}
          {[...replies].reverse().map((r) => (
            <div className="comment" key={r.id}>
              <button onClick={() => profile(who(r.user))}>
                <Avatar person={who(r.user)} size={38} />
              </button>
              <div>
                <button onClick={() => profile(who(r.user))}>
                  <strong>{who(r.user)?.name}</strong>{" "}
                  <span className="time">· {age(r.time, clock)}</span>
                </button>
                <p>{r.text}</p>
              </div>
              {(r.user === data.me ||
                (data.editor && !r.id.startsWith("fact"))) && (
                <button
                  className="icon"
                  aria-label="Delete comment"
                  onClick={() =>
                    send(
                      { kind: "removeReply", target: r.id },
                      "Comment removed",
                    )
                  }
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </section>
      </>
    );
  }
  const quiz = <Quiz now={clock} me={data.me} posts={posts} />;
  const favorites = new Set(
    posts.filter((p) => interests?.includes(p.topic)).map((p) => p.author),
  );
  const recommended = people.filter(
    (u) =>
      u.id !== data.me &&
      !has("follow", u.id) &&
      posts.some((p) => p.author === u.id),
  );
  const ranked = [...posts].sort(
    (a, b) => count("like", b.id) - count("like", a.id),
  );
  const topicList = Object.keys(topics);
  const topicButton = (name: string) => (
    <button key={name} className="tag" onClick={() => go("topic/" + name)}>
      <TopicInk name={name} size={25} /> {name}
    </button>
  );
  const alerts = [
    ...(data.discussionAlerts ?? []).map((a) => ({
      time: a.time,
      label: a.label,
      path: "discuss/" + a.room + "/" + a.message,
    })),
    ...data.actions
      .filter(
        (a) =>
          a.user !== data.me &&
          (a.kind === "follow"
            ? a.target === data.me
            : posts.some((p) => p.id === a.target && p.author === data.me)),
      )
      .map((a) => ({
        time: a.time,
        path: a.kind === "follow" ? "profile/" + a.user : "fact/" + a.target,
        label:
          who(a.user)?.name +
          (
            {
              like: " liked your fact",
              repost: " reposted your fact",
              follow: " followed you",
            } as Record<string, string>
          )[a.kind],
      })),
    ...data.comments
      .filter(
        (r) =>
          r.user !== data.me &&
          posts.some((p) => p.id === r.target && p.author === data.me),
      )
      .map((c) => ({
        time: c.time,
        path: "fact/" + c.target,
        label: who(c.user)?.name + " commented on your fact",
      })),
    ...data.posts
      .filter((p) => p.author === data.me)
      .map((p) => ({
        time: p.time,
        path: p.status === "published" ? "fact/" + p.id : "profile/submissions",
        label:
          (
            {
              published: "Your fact was published",
              pending: "Your fact is in review",
              returned: "Your fact needs changes",
            } as Record<string, string>
          )[p.status] +
          " · " +
          p.text.slice(0, 56) +
          "…",
      })),
    ...(data.editor
      ? [...needsReview, ...data.challenges].map((p) => ({
          time: p.time,
          path: "review",
          label:
            "status" in p
              ? "A fact needs review"
              : "A reader suggested a correction",
        }))
      : []),
  ].sort((a, b) => b.time - a.time);
  const unread = alerts.some((a) => a.time > data.seen);
  const tabs = (list: string[], active: string, fn: (name: string) => void) => (
    <div className="tabs">
      {list.map((t) => (
        <button key={t} aria-pressed={t === active} onClick={() => fn(t)}>
          {t}
        </button>
      ))}
    </div>
  );
  const top = (title: ReactNode, goBack = false, extra?: ReactNode) => (
    <div className="top">
      {goBack && (
        <button aria-label="Back" className="icon" onClick={back}>
          <ArrowLeft />
        </button>
      )}
      <h1>{title}</h1>
      {extra}
    </div>
  );
  const sign = (
    <div className="stack">
      <p>
        Create your Factly profile to follow people and share facts. Choose your
        own display name and handle.
      </p>
      <a
        className="primary"
        target="_top"
        href={
          returnTo
            ? "/signin-with-chatgpt?return_to=" + encodeURIComponent(returnTo)
            : signIn
        }
      >
        Continue to Factly
      </a>
    </div>
  );
  const search = (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        const val = String(new FormData(e.currentTarget).get("q")).trim();
        go("explore/" + encodeURIComponent(val));
      }}
    >
      <Search size={21} />
      <input
        name="q"
        aria-label="Search facts and people"
        placeholder="Search facts, people, topics"
        maxLength={100}
        autoComplete="off"
      />
    </form>
  );
  const myProfile = (u: Person) => {
    const mine = u.id === data.me;
    const list = posts.filter((p) => p.author === u.id);
    const queued = data.posts.filter(
      (p) => p.author === u.id && p.status !== "published",
    );
    const choices = [
      "Facts",
      "Reposts",
      ...(mine ? ["Likes", "Submissions"] : []),
    ];
    return (
      <>
        {top(mine ? "Profile" : u.name, true)}
        <div className="box profile">
          <div className="personRow">
            <Avatar person={u} size={76} />
            {mine ? (
              <button className="outline" onClick={() => open("edit")}>
                Edit profile
              </button>
            ) : (
              follow(u)
            )}
          </div>
          <h2>{u.name}</h2>
          <span className="muted">@{u.handle}</span>
          <p>{u.bio}</p>
          <div className="stats">
            <span>
              <b>{list.length}</b> facts
            </span>
            <button onClick={() => open("followers", undefined, u)}>
              <b>{count("follow", u.id)}</b> followers
            </button>
            <button onClick={() => open("following", undefined, u)}>
              <b>
                {
                  actions.filter((a) => a.kind === "follow" && a.user === u.id)
                    .length
                }
              </b>{" "}
              following
            </button>
          </div>
          {u.id.startsWith("editorial") && (
            <small>Illustrative contributor · Factly starter collection</small>
          )}
          {mine && queued.length > 0 && (
            <button
              className="textLink"
              onClick={() => setProfileTab("Submissions")}
            >
              {queued.length} in review or returned
            </button>
          )}
        </div>
        {tabs(choices, profileTab, setProfileTab)}
        {profileTab === "Submissions" && mine ? (
          queued.length ? (
            queued.map((p) => (
              <div key={p.id} className="box pad stack">
                <strong>
                  {p.status === "pending"
                    ? "Awaiting review"
                    : "Changes requested"}
                </strong>
                <p>{p.text}</p>
                {p.note && <p>{p.note}</p>}
                <div className="buttonrow">
                  {p.status === "returned" && (
                    <button
                      className="outline"
                      onClick={() => open("submit", p)}
                    >
                      Revise
                    </button>
                  )}
                  <button
                    className="textLink"
                    onClick={() => open("remove", p)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="box empty">
              Your submitted facts will appear here until published.
            </div>
          )
        ) : (
          listing(
            profileTab === "Facts"
              ? list
              : posts.filter((p) =>
                  has(profileTab === "Reposts" ? "repost" : "like", p.id, u.id),
                ),
          )
        )}
      </>
    );
  };
  function explore() {
    let q = "";
    try {
      q = id === "people" ? "" : decodeURIComponent(id || "");
    } catch {}
    const term = (query || q).toLowerCase().trim().replace(/^[@#]/, "");
    const results = people.filter((u) =>
      (u.name + " " + u.handle).toLowerCase().includes(term),
    );
    return (
      <>
        {top("Explore")}
        <div className="search inner">
          <Search />
          <input
            type="search"
            aria-label="Search all"
            placeholder="Find a fact, person or topic"
            value={query || q}
            onChange={(e) => {
              setQuery(e.target.value);
              if (id) {
                history.replaceState(history.state, "", "#explore");
                setRoute("explore");
              }
            }}
          />
        </div>
        {!term && id !== "people" && (
          <>
            <div className="box pad stack">
              <h2>Topics</h2>
              <div className="tags">{topicList.map(topicButton)}</div>
            </div>
            <div className="miniQuiz">{quiz}</div>
            <button className="outline random" onClick={random}>
              <Shuffle size={18} />
              Surprise me
            </button>
          </>
        )}
        {results.length > 0 && (
          <div className="box pad stack">
            <h2>People</h2>
            {results
              .slice(0, term ? 30 : id === "people" ? people.length : 4)
              .map((u) => personRow(u))}
          </div>
        )}
        <h2>{term ? "Results" : "Popular facts"}</h2>
        {listing(
          ranked.filter((p) =>
            [
              p.topic,
              p.source,
              p.text,
              who(p.author)?.name,
              who(p.author)?.handle,
            ]
              .join(" ")
              .toLowerCase()
              .includes(term),
          ),
          "No facts found. Try a different topic.",
        )}
      </>
    );
  }
  function content() {
    if (view === "discuss")
      return (
        <Discussions
          key={data.me + route}
          roomId={id}
          focus={route.split("/")[2]}
          me={me}
          editor={data.editor}
          go={go}
          notify={notify}
        />
      );
    if (view === "books") return <Books key={data.me} />;
    if (view === "trivia" || view === "invite")
      return (
        <Trivia
          key={route}
          me={data.me}
          roomId={view === "trivia" && id !== "new-books" ? id : undefined}
          presetBooks={view === "trivia" && id === "new-books"}
          invite={view === "invite" ? id : undefined}
          go={go}
        />
      );
    if (!me && ["profile", "bookmarks", "notifications"].includes(view) && !id)
      return (
        <>
          {top("Join Factly")}
          <div className="box pad">{sign}</div>
        </>
      );
    if (view === "fact" && current)
      return (
        <>
          {top(
            "Fact",
            true,
            <button className="textLink" onClick={random}>
              <Shuffle size={18} />
              Surprise me
            </button>,
          )}
          {conversation(current)}
        </>
      );
    if (view === "topic" && topicList.includes(id))
      return (
        <>
          {top(
            <span className="topicTitle">
              <TopicInk name={id} size={32} />
              {id}
            </span>,
            true,
          )}
          {listing(posts.filter((p) => p.topic === id))}
        </>
      );
    if (view === "bookmarks")
      return (
        <>
          {top("Bookmarks")}
          {listing(
            data.actions
              .filter((a) => a.kind === "save")
              .sort((a, b) => b.time - a.time)
              .map((a) => posts.find((p) => p.id === a.target)!)
              .filter(Boolean),
            "Use the bookmark icon on a fact to save it here.",
          )}
        </>
      );
    if (route === "profile/submissions" && me) return myProfile(me);
    if (view === "profile" && who(id || data.me))
      return myProfile(who(id || data.me));
    if (view === "explore") return explore();
    if (view === "notifications")
      return (
        <>
          {top("Notifications")}
          <section className="box pad stack">
            {alerts.length ? (
              alerts.map((a, i) => (
                <button key={i} className="activity" onClick={() => go(a.path)}>
                  <Bell size={20} />
                  <span>{a.label}</span>
                  <small>{age(a.time, clock)}</small>
                </button>
              ))
            ) : (
              <div className="empty">
                New followers, reactions, comments and fact checks will appear
                here.
              </div>
            )}
          </section>
        </>
      );
    if (view === "review" && data.editor)
      return (
        <>
          {top("Review queue", true)}
          {needsReview.map((p) => (
            <div className="box pad stack" key={p.id}>
              <strong>
                {p.topic} · @{who(p.author).handle}
              </strong>
              <p>{p.text}</p>
              <button className="outline" onClick={() => open("review", p)}>
                Check source
              </button>
            </div>
          ))}
          {data.challenges.map((c) => {
            const p = posts.find((p) => p.id === c.target);
            return (
              <div key={c.id} className="box pad stack">
                <h3>Correction from @{who(c.user).handle}</h3>
                <p>{c.text}</p>
                {p && (
                  <>
                    <p>{p.text}</p>
                    <a
                      className="textLink"
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Read {p.source}
                    </a>
                    <button
                      className="outline"
                      onClick={() => open("remove", p)}
                    >
                      Withdraw fact
                    </button>
                  </>
                )}
                <button
                  className="textLink"
                  onClick={() => send({ kind: "dismiss", target: c.id })}
                >
                  Dismiss suggestion
                </button>
              </div>
            );
          })}
          {!needsReview.length && !data.challenges.length && (
            <div className="box empty">
              You’re all caught up. New facts and suggested corrections will
              appear here.
            </div>
          )}
        </>
      );
    if (view !== "home")
      return (
        <>
          {top("Unavailable", true)}
          <div className="box empty">
            This page is unavailable.{" "}
            <button className="textLink" onClick={() => go("home")}>
              Go home
            </button>
          </div>
        </>
      );
    const feed =
      tab === "Popular"
        ? ranked
        : tab === "For you"
          ? personalize(posts, interests || [], firstAnswer)
          : posts;
    const displayed = feed.filter(
      (p) =>
        (tab !== "Following" ||
          has("follow", p.author) ||
          actions.some(
            (a) =>
              a.kind === "repost" && a.target === p.id && has("follow", a.user),
          )) &&
        (!filter || p.topic === filter) &&
        (!photos || p.photo),
    );
    return (
      <>
        <header className="feedHead">
          {tabs(["For you", "Following", "Popular"], tab, setTab)}
          <button
            className={cx("icon", !!(filter || photos) && "selected")}
            aria-label="Feed preferences"
            onClick={() => open("filter")}
          >
            <SlidersHorizontal size={21} />
          </button>
        </header>
        {(filter || photos) && (
          <button
            className="activeFilter"
            onClick={() => {
              setFilter("");
              setPhotos(false);
            }}
          >
            {[filter, photos && "Photos only"].filter(Boolean).join(" · ")}{" "}
            <X size={16} />
          </button>
        )}
        {displayed.length ? (
          listing(displayed)
        ) : tab === "Following" ? (
          <section className="box pad stack">
            <h2>Your following feed</h2>
            <p>Follow people to see their facts and reposts here.</p>
            {recommended.slice(0, 4).map((u) => personRow(u))}
          </section>
        ) : (
          <div className="box empty">No facts match these preferences.</div>
        )}
      </>
    );
  }
  const options = (mobile: boolean) => (
    <div className="stack menuOptions">
      {mobile && (
        <>
          <button onClick={() => go("profile")}>
            <CircleUserRound />
            Profile
          </button>
          <button onClick={() => go("bookmarks")}>
            <Bookmark />
            Bookmarks
          </button>
          <button onClick={random}>
            <Dices />
            Surprise me
          </button>
          <button onClick={() => open("quiz")}>
            <ZapIcon />
            Daily quiz
          </button>
        </>
      )}
      <button onClick={() => open("appearance")}>
        <Palette /> Customize
      </button>
      <button onClick={editInterests}>
        <SlidersHorizontal />
        Interest quiz
      </button>
      {me && (
        <button onClick={() => open("edit")}>
          <Settings2 />
          Edit profile
        </button>
      )}
      {data.editor && (
        <a href="/dashboard">
          <ChartNoAxesCombined />
          Owner dashboard
        </a>
      )}
      {data.editor && (
        <button onClick={() => go("review")}>
          <ShieldCheck />
          Review queue ({needsReview.length + data.challenges.length})
        </button>
      )}
      <button onClick={() => open("install")}>
        <Smartphone />
        Get the app
      </button>
      <button onClick={() => open("about")}>
        <BookOpen />
        About Factly
      </button>
      {me ? (
        <a href={signOut} target="_top">
          <LogOut />
          Sign out
        </a>
      ) : (
        <a href={signIn} target="_top">
          <CircleUserRound />
          Sign in
        </a>
      )}
    </div>
  );
  function modal(m: Popup) {
    const p = m.post!,
      u = m.person!,
      props = { busy, send, close };
    switch (m.type) {
      case "sign":
        return sign;
      case "menu":
        return options(true);
      case "account":
        return options(false);
      case "quiz":
        return quiz;
      case "edit":
        return <Edit person={me} {...props} />;
      case "submit":
        return <Compose person={me} retry={m.post} {...props} />;
      case "review":
        return <Review post={p} {...props} />;
      case "photo":
        return (
          <div className="stack">
            <img
              className="fullImage"
              src={p.photo!.image}
              alt={p.photo!.alt}
            />
            <a
              className="credit"
              href={p.photo!.url}
              target="_blank"
              rel="noreferrer"
            >
              {p.photo!.credit}
            </a>
          </div>
        );
      case "install":
        return (
          <Install
            prompt={
              installPrompt
                ? async () => {
                    await installPrompt.prompt();
                    setInstall(undefined);
                  }
                : undefined
            }
          />
        );
      case "source":
        return <Source post={p} />;
      case "about":
        return (
          <div className="stack">
            <Brand />
            <p>
              Share one surprising thing at a time. Each submission needs a
              source. A reviewer opens the link and checks the claim before
              publication. Open any fact check to see the evidence and extra
              context.
            </p>
            <p>
              Found a mistake? Use the three dots on a fact to suggest a
              correction. Discussions, comments and profile bios are community
              contributions and aren’t checked.
            </p>
            <p className="muted">
              Signed-in members can read discussion posts. Trivia group members
              see each other’s names and scores. Invite-only groups require a
              code. The owner sees your profile, signup source, days active and
              daily counts of actions. Your interests, bookmarks and reading
              shelf stay private.
            </p>
            <p className="muted">
              The starter collection uses fictional profiles, example reactions
              and sample discussion. Portraits are illustrative. Open a photo to
              see its credit.
            </p>
            <a className="textLink" href="/people/credits.json" target="_blank">
              Portrait credits
            </a>
            <a
              className="textLink"
              href="/interests/credits.json"
              target="_blank"
            >
              Interest quiz photos
            </a>
          </div>
        );
      case "filter":
        return (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const values = new FormData(e.currentTarget);
              setFilter(String(values.get("topic") || ""));
              setPhotos(values.has("photos"));
              close();
            }}
          >
            <div className="interestSettings">
              <div>
                <strong>Your interests</strong>
                <p className="muted">
                  {interests?.length ? interests.join(" · ") : "All topics"}
                </p>
              </div>
              <button
                className="textLink"
                type="button"
                onClick={editInterests}
              >
                {interests?.length ? "Retake quiz" : "Interest quiz"}
              </button>
            </div>
            <label>
              Topic
              <span className="field">
                <select name="topic" defaultValue={filter}>
                  <option value="">All topics</option>
                  {topicList.map((t) => (
                    <option value={t} key={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronRight className="down" size={18} />
              </span>
            </label>
            <label className="confirm">
              <input type="checkbox" defaultChecked={photos} name="photos" />
              Only show facts with photos
            </label>
            <button className="primary">Apply preferences</button>
          </form>
        );
      case "options":
        return (
          <div className="stack menuOptions">
            {p.author !== data.me && (
              <button
                onClick={() => {
                  close();
                  toggle("follow", p.author);
                }}
              >
                {has("follow", p.author) ? (
                  <>
                    <UserMinus />
                    Unfollow
                  </>
                ) : (
                  <>
                    <UserPlus />
                    Follow
                  </>
                )}{" "}
                @{who(p.author).handle}
              </button>
            )}
            <button onClick={() => open("source", p)}>
              <BadgeCheck />
              See fact check
            </button>
            <button onClick={() => copy(p)}>
              <Copy />
              Copy link
            </button>
            <button onClick={() => auth("challenge", p)}>
              <Flag />
              Suggest a correction
            </button>
            {(data.editor || p.author === data.me) && (
              <button onClick={() => open("remove", p)}>
                <Trash2 />
                Withdraw fact
              </button>
            )}
          </div>
        );
      case "remove":
        return (
          <div className="stack">
            <p>{p.text}</p>
            <p>This removes the fact and its discussion for everyone.</p>
            <button
              className="primary danger"
              onClick={async () => {
                if (
                  await send({ kind: "remove", target: p.id }, "Fact removed")
                ) {
                  close();
                  if (view === "fact") go("home");
                }
              }}
            >
              Remove permanently
            </button>
          </div>
        );
      case "challenge":
        return (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await send(
                  {
                    kind: "challenge",
                    target: p.id,
                    text: new FormData(e.currentTarget).get("text"),
                  },
                  "Correction sent for review",
                )
              )
                close();
            }}
          >
            <p>{p.text}</p>
            <label>
              What needs correcting?
              <textarea
                name="text"
                required
                rows={4}
                placeholder="Describe the issue and share evidence if you can."
                maxLength={480}
              />
            </label>
            <button disabled={busy} className="primary">
              Send for review
            </button>
          </form>
        );
      case "share":
        return (
          <div className="stack">
            <p>{p.text}</p>
            <input
              aria-label="Link"
              readOnly
              value={postUrl(p)}
              onFocus={(e) => e.target.select()}
            />
            <button className="primary" onClick={() => copy(p)}>
              <Copy size={18} />
              Copy link
            </button>
          </div>
        );
      case "followers":
      case "following": {
        const list = people.filter((a) =>
          m.type === "followers"
            ? has("follow", u.id, a.id)
            : has("follow", a.id, u.id),
        );
        return (
          <div className="stack">
            {list.length ? (
              list.map((a) => personRow(a))
            ) : (
              <p>Nobody here yet.</p>
            )}
          </div>
        );
      }
    }
  }
  const navigation = nav.map(([path, title, Icon]) => (
    <a
      href={"#" + path}
      key={path}
      aria-current={
        view === path || (view === "invite" && path === "trivia")
          ? "page"
          : undefined
      }
      aria-label={title}
      title={title}
      className={"navItem " + path}
      onClick={() => {
        if (path === "home") {
          setTab("For you");
          window.scrollTo(0, 0);
        }
      }}
    >
      <span>
        <Icon />
        {path === "notifications" && unread && <i />}
      </span>
      {title}
    </a>
  ));
  if (quizActive)
    return (
      <Edition value={look}>
        <Interests
          current={interests}
          save={saveInterests}
          cancel={() => {
            if (interests === null) void saveInterests([]);
            else {
              setRetake(false);
              setError("");
            }
          }}
          error={error}
          expired={popup?.type === "sign"}
          busy={busy}
          posts={posts}
        />
      </Edition>
    );
  return (
    <Edition value={look}>
      <div className="shell">
        <aside className="left">
          <Brand />
          <nav>
            {navigation}
            <SidebarMore
              current={["bookmarks", "profile", "review"].includes(view)}
            >
              <a
                className="subnav"
                href="#bookmarks"
                aria-current={view === "bookmarks" ? "page" : undefined}
              >
                <Bookmark /> Bookmarks
              </a>
              <a
                className="subnav"
                href="#profile"
                aria-current={view === "profile" ? "page" : undefined}
                onClick={() => setProfileTab("Facts")}
              >
                <CircleUserRound /> Profile
              </a>
              <button className="subnav" onClick={random}>
                <Dices /> Surprise me
              </button>
              <button className="subnav" onClick={() => open("appearance")}>
                <Palette /> Customize
              </button>
              {data.editor && (
                <a
                  className="subnav"
                  href="/dashboard"
                  aria-label="Owner dashboard"
                  title="Owner dashboard"
                >
                  <ChartNoAxesCombined />
                  Dashboard
                </a>
              )}
              {data.editor && (
                <button
                  aria-label="Review queue"
                  title="Review queue"
                  className="subnav"
                  onClick={() => go("review")}
                >
                  <ShieldCheck />
                  Review queue{" "}
                  {needsReview.length + data.challenges.length || ""}
                </button>
              )}
              <button
                aria-label="Get the app"
                title="Get the app"
                className="subnav"
                onClick={() => open("install")}
              >
                <Smartphone />
                Get the app
              </button>
            </SidebarMore>
          </nav>
          <button
            aria-label="Post a fact"
            title="Post a fact"
            className="primary create"
            onClick={() => auth("submit")}
          >
            <Plus strokeWidth={2.5} />
            Post a fact
          </button>
          <footer>
            {me ? (
              <button
                aria-label="Account menu"
                title="Account menu"
                className="personRow bottom"
                onClick={() => open("account")}
              >
                <Avatar person={me} size={40} />
                <span className="personName">
                  <strong>{me.name}</strong>
                  <span className="muted">@{me.handle}</span>
                </span>
                <Ellipsis size={20} />
              </button>
            ) : (
              <a className="outline bottom" href={signIn} target="_top">
                Sign in
              </a>
            )}
          </footer>
        </aside>
        <div className="mobileTop">
          <button
            className="icon"
            aria-label="Account menu"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
          <Brand />
          <div className="mobileTools">
            <button
              className="icon"
              title="Customize"
              aria-label="Customize"
              onClick={() => open("appearance")}
            >
              <Palette size={22} />
            </button>
            <button
              aria-label="Daily quiz"
              className="icon"
              onClick={() => open("quiz")}
            >
              <ZapIcon size={22} />
            </button>
          </div>
        </div>
        <main>{content()}</main>
        <aside className="right">
          {search}
          {quiz}
          <section className="box block">
            <h2>Explore topics</h2>
            <div className="tags">{topicList.map(topicButton)}</div>
          </section>
          {recommended.length > 0 && (
            <section className="box block suggestions">
              <h2>Who to follow</h2>
              {[...recommended]
                .sort(
                  (a, b) =>
                    Number(favorites.has(b.id)) - Number(favorites.has(a.id)) ||
                    Number(
                      ["editorial4", "editorial3", "editorial5"].includes(b.id),
                    ) -
                      Number(
                        ["editorial4", "editorial3", "editorial5"].includes(
                          a.id,
                        ),
                      ),
                )
                .slice(0, 3)
                .map((u) => personRow(u))}
              <button className="textLink" onClick={() => go("explore/people")}>
                Show more
              </button>
            </section>
          )}
          <div className="footlinks">
            <button onClick={() => open("about")}>About Factly</button>
            <span>·</span>
            <button onClick={() => open("install")}>Get the app</button>
          </div>
        </aside>
        <nav className="dock">
          {navigation.slice(0, 3)}
          <button
            className="primary postMobile"
            aria-label="Post a fact"
            onClick={() => auth("submit")}
          >
            <Plus size={26} />
          </button>
          {navigation.slice(3)}
        </nav>
        {popup?.type === "appearance" ? (
          <Customizer
            value={look}
            onChange={(appearance) => pop({ type: "appearance", appearance })}
            busy={busy}
            error={error}
            onClose={close}
            onSave={async () => {
              if (
                await send(
                  { kind: "appearance", appearance: look },
                  "Your look is saved",
                )
              )
                close();
            }}
          />
        ) : (
          popup && (
            <Modal
              key={popup.type}
              title={titles[popup.type] || popup.post?.photo?.alt || "Factly"}
              close={close}
              wide={popup.type === "photo"}
            >
              {modal(popup)}
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
            </Modal>
          )
        )}
        {toast && !popup && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </Edition>
  );
}

// Keep extra shortcuts off the rail until requested. A native popover handles
// keyboard focus, outside taps and Escape even on the narrow icon-only rail.
function SidebarMore({
  current,
  children,
}: {
  current: boolean;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const menu = panel.current!;
    const rail = menu.closest("aside");
    const dismiss = () => menu.hidePopover();
    window.addEventListener("resize", dismiss);
    window.addEventListener("hashchange", dismiss);
    rail?.addEventListener("scroll", dismiss);
    return () => {
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("hashchange", dismiss);
      rail?.removeEventListener("scroll", dismiss);
    };
  }, [expanded]);
  return (
    <>
      <button
        className="navItem moreTrigger"
        popoverTarget="sidebar-more"
        aria-label="More"
        title="More"
        aria-expanded={expanded}
        data-current={current}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const menu = panel.current!;
          menu.style.left = rect.left + "px";
          const above = rect.top > window.innerHeight - rect.bottom;
          menu.style.top = above ? "auto" : rect.bottom + 6 + "px";
          menu.style.bottom = above
            ? window.innerHeight - rect.top + 6 + "px"
            : "auto";
          menu.style.maxHeight =
            (above ? rect.top : window.innerHeight - rect.bottom) - 16 + "px";
        }}
      >
        <span>
          <CircleEllipsis />
        </span>{" "}
        More
      </button>
      <div
        popover="auto"
        id="sidebar-more"
        className="sideLinks"
        ref={panel}
        onToggle={(event) =>
          setExpanded(event.currentTarget.matches(":popover-open"))
        }
        onClick={(event) => {
          if ((event.target as Element).closest("button,a"))
            event.currentTarget.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}
