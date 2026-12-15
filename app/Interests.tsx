"use client";
import { useRef, useState } from "react";
import { Check, Plus, Sparkles } from "lucide-react";
import { topics, type Fact } from "./model";
import "./interests.css";

const artwork: Record<string, string> = {
  Space: "moon",
  Animals: "otter",
  History: "history",
  Science: "science",
  Food: "popcorn",
  Earth: "volcano",
  Culture: "wave",
};
const all = Object.keys(artwork);
const questions: Record<string, string> = {
  fact1: "Why does an octopus need three hearts?",
  fact2: "How can a year be shorter than one spin?",
  fact3: "What did someone complain about 3,800 years ago?",
  fact4: "How heavy is a fluffy white cloud?",
  fact5: "What kind of flower gives us vanilla?",
  fact6: "Where do sea otters hide their snacks?",
  fact7: "What’s hiding inside Hokusai’s Great Wave?",
  fact8: "Does time pass faster upstairs?",
  fact9: "Where is the world’s biggest waterfall?",
  fact10: "How fast is the Moon drifting away?",
  fact11: "How much did it once cost to mail a baby?",
  fact12: "Which berries aren’t really berries?",
  fact13: "What happens when a pianist plays no notes?",
  fact14: "Which mountain reaches farthest from Earth’s center?",
  fact15: "Why does ice float?",
  fact16: "Can a hummingbird fly backward?",
  fact17: "Why do some popcorn kernels refuse to pop?",
  fact18: "What color is a sunset on Mars?",
};
const prompts = [
  "fact18",
  "fact6",
  "fact8",
  "fact3",
  "fact12",
  "fact9",
  "fact7",
  "fact10",
  "fact1",
  "fact4",
  "fact17",
  "fact15",
  "fact11",
  "fact13",
  "fact16",
  "fact14",
  "fact2",
  "fact5",
];

// Keep newer posts at the front of each topic. Make space for other topics between rounds.
export function personalize(
  posts: Fact[],
  interests: string[],
  first?: string,
) {
  if (!interests.length) return posts;
  const chosen = posts.find(
    (p) => p.id === first && interests.includes(p.topic),
  );
  const result: Fact[] = chosen ? [chosen] : [];
  const other = posts.filter((p) => !interests.includes(p.topic));
  const order = chosen
    ? [...interests.filter((t) => t !== chosen.topic), chosen.topic]
    : interests;
  const queues = order.map((t) =>
    posts.filter((p) => p !== chosen && p.topic === t),
  );
  let extra = 0;
  for (let i = 0; queues.some((q) => q.length > i); i++) {
    for (const q of queues) {
      if (!q[i]) continue;
      result.push(q[i]);
      if (result.length % 4 === 3 && extra < other.length)
        result.push(other[extra++]);
    }
  }
  return [...result, ...other.slice(extra)];
}

type Props = {
  current: string[] | null;
  posts: Fact[];
  save: (values: string[], first?: string) => void;
  cancel: () => void;
  busy: boolean;
  error: string;
  expired: boolean;
};
export default function Interests({
  current,
  posts,
  save,
  cancel,
  busy,
  error,
  expired,
}: Props) {
  const [picks, setPicks] = useState(current || []);
  const [step, setStep] = useState(1);
  const [first, pick] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const ordered = prompts
    .map((id) => posts.find((p) => p.id === id))
    .filter((p): p is Fact => !!p);
  const choices = personalize(
    ordered.filter((p) => picks.includes(p.topic)),
    picks,
  ).slice(0, 4);
  const likeAll = picks.length === all.length;
  function select(topic: string) {
    if (topic === "Everything") setPicks(likeAll ? [] : all);
    else
      setPicks(
        picks.includes(topic)
          ? picks.filter((t) => t !== topic)
          : [...picks, topic],
      );
    pick("");
  }
  function page(n: number) {
    setStep(n);
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }
  function finish(id?: string) {
    const topic = choices.find((p) => p.id === id)?.topic;
    save(topic ? [topic, ...picks.filter((t) => t !== topic)] : picks, id);
  }
  return (
    <div className="welcome">
      <header className="welcomeBar">
        <div className="brand">
          <img src="/favicon.svg" alt="" />
          Factly
        </div>
        <div className="progressDots" aria-label={"Question " + step + " of 2"}>
          <span className="done" />
          <span className={step === 2 ? "done" : ""} />
          <small>{step} of 2</small>
        </div>
        <button
          disabled={busy}
          onClick={step === 2 ? () => finish() : cancel}
          className="quiet"
        >
          {step === 1 && current ? "Cancel" : "Skip"}
        </button>
      </header>
      <main className="pickContent">
        <div className="pickTitle">
          <h1 ref={heading} tabIndex={-1}>
            {step === 1 ? (
              <>
                What are you <em>curious</em> about?
              </>
            ) : (
              <>
                Which question <em>hooks you?</em>
              </>
            )}
          </h1>
          <p>
            {step === 1
              ? "Pick as many topics as you like to personalize your feed."
              : "Choose one and we’ll put the answer at the top of your feed."}
          </p>
        </div>
        {step === 1 ? (
          <div className="pickGrid" role="group" aria-label="Interests">
            {[...all, "Everything"].map((name) => {
              const everything = name === "Everything";
              const selected = everything ? likeAll : picks.includes(name);
              return (
                <button
                  type="button"
                  key={name}
                  className={"pickCard" + (everything ? " pickAll" : "")}
                  aria-pressed={selected}
                  disabled={busy}
                  onClick={() => select(name)}
                >
                  <img
                    alt=""
                    src={
                      everything
                        ? "/bulb.svg"
                        : "/interests/" + artwork[name] + ".webp"
                    }
                  />
                  <span className="pickMark">
                    {selected ? <Check size={17} /> : <Plus size={17} />}
                  </span>
                  <strong>{name}</strong>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className="questionList"
            role="group"
            aria-label="First question"
          >
            {choices.map((p) => (
              <button
                key={p.id}
                className="questionRow"
                aria-pressed={first === p.id}
                disabled={busy}
                onClick={() => pick(p.id)}
              >
                <span className="questionEmoji" aria-hidden>
                  {topics[p.topic]}
                </span>
                <span>{questions[p.id]}</span>
                <span className="pickMark">
                  {first === p.id && <Check size={17} />}
                </span>
              </button>
            ))}
          </div>
        )}
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        {expired && (
          <a
            className="textLink"
            target="_top"
            href="/signin-with-chatgpt?return_to=%2F"
          >
            Sign in again to save your interests
          </a>
        )}
        <div className="pickActions">
          {step === 2 && (
            <button className="outline" disabled={busy} onClick={() => page(1)}>
              Back
            </button>
          )}
          {step === 1 ? (
            <button
              className="primary"
              disabled={!picks.length || busy}
              onClick={() =>
                choices.length > 1 ? page(2) : finish(choices[0]?.id)
              }
            >
              Continue{" "}
              {picks.length > 0 && (
                <span className="pickCounter">{picks.length}</span>
              )}
            </button>
          ) : (
            <button
              className="primary"
              disabled={!choices.some((p) => p.id === first) || busy}
              onClick={() => finish(first)}
            >
              <Sparkles size={19} />
              Show my feed
            </button>
          )}
        </div>
        {step === 1 && !!current?.length && (
          <button disabled={busy} className="quiet" onClick={() => save([])}>
            Clear my interests
          </button>
        )}
      </main>
    </div>
  );
}
