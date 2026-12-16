"use client";
import { useRef, useState } from "react";
import { X, Copy, Timer } from "lucide-react";

export default function Challenge({ login }: { login: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [reveal, set] = useState(false),
    [copied, done] = useState(false);
  async function share() {
    const url = location.origin + "/?via=friends";
    try {
      if (navigator.share)
        await navigator.share({
          url,
          title: "Factly",
          text: "Five seconds. Can you find the mountain?",
        });
      else {
        await navigator.clipboard.writeText(url);
        done(true);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        window.prompt("Copy the challenge link", url);
    }
  }
  return (
    <>
      <button
        className="tryFactly"
        onClick={() => {
          set(false);
          done(false);
          modal.current?.showModal();
        }}
      >
        <Timer size={18} />
        Try the five-second challenge
      </button>
      <dialog className="waveQuiz" ref={modal} aria-labelledby="waveTitle">
        <div>
          <button
            className="closeQuiz"
            aria-label="Close challenge"
            onClick={() => modal.current?.close()}
          >
            <X size={21} />
          </button>
          <strong>Factly • The Trivia Club</strong>
          <h2 id="waveTitle">
            {reveal ? "There’s Mount Fuji." : "Can you find the mountain?"}
          </h2>
          <div className="waveArt">
            <img
              src="/media/wave.jpg"
              alt="A curling blue wave towers over boats. A snow-capped peak sits in the distance."
              loading="lazy"
            />
            {reveal && <span />}
          </div>
          <p>
            {reveal
              ? "That little peak between the boats is the subject of Hokusai’s series Thirty-six Views of Mount Fuji."
              : "Give yourself five seconds. Look beyond the wave."}
          </p>
          <a
            className="waveCredit"
            target="_blank"
            rel="noopener noreferrer"
            href="https://www.metmuseum.org/art/collection/search/45434"
          >
            Hokusai · The Met, JP1847 · Public domain
          </a>
          {reveal ? (
            <>
              <a href={login} target="_top" className="primary">
                Join Factly with ChatGPT
              </a>
              <button onClick={share} className="tryFactly">
                <Copy size={16} />
                {copied ? "Link copied" : "Challenge a friend"}
              </button>
            </>
          ) : (
            <button className="primary" onClick={() => set(true)}>
              Show me the answer
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
