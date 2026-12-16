"use client";
import { useEffect, useState, type FormEvent } from "react";
import { AtSign, Check } from "lucide-react";
import { attribution, avatars, signIn, signOut, type Person } from "./model";
import Challenge from "./Challenge";
import "./join.css";

type Props = {
  authenticated: boolean;
  previous?: Pick<Person, "name" | "avatar" | "handle">;
};

function Collage() {
  return (
    <div className="joinArt" aria-hidden="true">
      <div>
        <img src="/media/octopus.jpg" alt="" />
        <img src="/interests/wave.webp" alt="" />
      </div>
      <div>
        <span>
          <img src="/bulb.svg" alt="" />
        </span>
        <img src="/media/moon.jpg" alt="" />
      </div>
      <svg className="gleam" viewBox="0 0 106 106" fill="#ffdf54">
        <path
          d="M53 5Q57 47 100 52Q59 58 52 101Q46 59 5 54Q47 47 53 5Z"
          stroke="#221a37"
          strokeLinejoin="round"
          strokeWidth="4"
        />
      </svg>
      <svg
        className="rays"
        viewBox="0 0 60 65"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      >
        <path d="M5 51 29 54M16 16 36 35M51 4 53 27" />
      </svg>
    </div>
  );
}

export default function Join({ authenticated, previous }: Props) {
  const [avatar, pick] = useState(previous?.avatar || avatars[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [login, setLogin] = useState(signIn);
  useEffect(() => {
    function update() {
      const hash = location.hash;
      const via = attribution(new URLSearchParams(location.search).get("via"));
      const path =
        "/" +
        (via === "direct" ? "" : "?via=" + via) +
        (hash === "#trivia" ||
        hash === "#books" ||
        /^#discuss(?:\/[a-zA-Z0-9-]{1,80}(?:\/[a-zA-Z0-9-]{1,80})?)?$/.test(
          hash,
        ) ||
        /^#(?:fact|topic|profile|trivia|invite)\/[a-zA-Z0-9-]+$/.test(hash)
          ? hash
          : "");
      setLogin("/signin-with-chatgpt?return_to=" + encodeURIComponent(path));
    }
    update();
    window.addEventListener("hashchange", update);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => window.removeEventListener("hashchange", update);
  }, []);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "register",
          avatar,
          ...fields,
          via: attribution(new URLSearchParams(location.search).get("via")),
        }),
      });
      if (res.status === 401) {
        location.reload();
        return;
      }
      const body = (await res.json()) as {
        registered?: boolean;
        error?: string;
      };
      if (res.ok && body.registered) {
        location.reload();
        return;
      }
      setError(body.error || "Couldn’t finish signup. Please try again.");
    } catch {
      setError(
        "Couldn’t connect to Factly. Check your connection and try again.",
      );
    }
    setBusy(false);
  }
  return (
    <div className={"joinPage" + (authenticated ? " registerPage" : "")}>
      <header className="joinBar">
        <div className="brand">
          <img src="/favicon.svg" alt="" />
          Factly
        </div>
        {authenticated ? (
          <a href={signOut} target="_top" className="textLink">
            Switch account
          </a>
        ) : (
          <div>
            <span>Already a member?</span>
            <a href={login} target="_top" className="outline">
              Log in
            </a>
          </div>
        )}
      </header>
      <main className="joinMain">
        {authenticated ? (
          <form onSubmit={create} className="joinForm">
            <h1>{previous ? "Confirm your profile" : "Create your profile"}</h1>
            <p>Choose how other members will see you on Factly.</p>
            <fieldset>
              <legend>Pick an avatar</legend>
              <div className="picks">
                {avatars.map((a) => (
                  <button
                    type="button"
                    key={a}
                    aria-pressed={a === avatar}
                    onClick={() => pick(a)}
                  >
                    {a}
                    {a === avatar && <Check size={14} />}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              Display name
              <input
                required
                maxLength={32}
                autoComplete="nickname"
                name="name"
                defaultValue={previous?.name}
                placeholder="Your name or nickname"
              />
            </label>
            <label>
              Handle
              <span className="field start">
                <AtSign size={18} />
                <input
                  required
                  minLength={3}
                  maxLength={20}
                  autoCapitalize="off"
                  spellCheck="false"
                  autoCorrect="off"
                  autoComplete="username"
                  pattern="[a-zA-Z0-9_]+"
                  name="handle"
                  aria-describedby="handleHelp"
                  defaultValue={previous?.handle}
                  placeholder="yourhandle"
                />
              </span>
            </label>
            <small id="handleHelp">
              Use 3–20 letters, numbers or underscores.
            </small>
            <small className="dataNote">
              The owner can see your profile, signup source, days active and
              action counts. Your interests, bookmarks and reading shelf stay
              private.
            </small>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="primary" disabled={busy}>
              {busy
                ? "Saving…"
                : previous
                  ? "Confirm profile"
                  : "Create account"}
            </button>
          </form>
        ) : (
          <section className="joinIntro">
            <h1>
              For the <br />
              endlessly <br />
              <em>
                curious.
                <svg
                  viewBox="0 0 270 20"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 15Q118 -4 265 11"
                    fill="none"
                    stroke="#ffce38"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
            <p>
              Discover surprising facts, check the sources, and share your
              favorites with people who love a good rabbit hole.
            </p>
            <a href={login} target="_top" className="primary">
              Sign up for Factly
            </a>
            <small>Your email stays private.</small>
            <Challenge login={login} />
          </section>
        )}
        <Collage />
      </main>
    </div>
  );
}
