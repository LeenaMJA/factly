"use client";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, AtSign, Check } from "lucide-react";
import { attribution, avatars, signIn, signOut, type Person } from "./model";
import Challenge from "./Challenge";
import { Brand } from "./parts";
import "./join.css";

type Props = {
  authenticated: boolean;
  previous?: Pick<Person, "name" | "avatar" | "handle">;
};

function WavePrint() {
  return (
    <figure className="joinArt">
      <img src="/quiz-bird.svg" className="joinBird" alt="" />
      <img
        src="/media/wave.jpg"
        className="joinWave"
        alt="A cresting blue wave curls over three narrow boats."
      />
      <figcaption>
        <span>Fig. 01</span>
        <em>The Great Wave</em>
        <span>Hokusai</span>
      </figcaption>
    </figure>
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
        <Brand />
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
              <em>curious.</em>
            </h1>
            <p>
              Find surprising facts, check the sources, and play trivia with
              people who love a good rabbit hole.
            </p>
            <a href={login} target="_top" className="primary">
              Sign up for Factly
              <ArrowRight size={19} aria-hidden="true" />
            </a>
            <small>Your email stays private.</small>
            <Challenge login={login} />
          </section>
        )}
        <WavePrint />
      </main>
    </div>
  );
}
