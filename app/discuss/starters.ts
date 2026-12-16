import { catalog } from "../books/catalog";
import type { Title } from "./model";

// These are editorial prompts. No posts or participants are simulated.
const questions: Record<string, string> = {
  "11": "Which rule of Wonderland would you bring back to our world?",
  "84": "Who owes the most to whom in this story?",
  "1342": "Which character did you most change your mind about?",
  "23": "Which passage would you want to read aloud to someone?",
  "35": "If you could visit one year and come back, which would you choose?",
  "55": "What would you ask the Wizard for?",
  "1661": "Which clue did you catch before Holmes explained it?",
  "113": "Which place in your life feels a little like the garden?",
  "2701": "Which detour from the main story did you enjoy most?",
  "45": "What would Anne rename in your neighborhood?",
  "20203": "Which of Franklin’s habits would you try for a week?",
  "74": "Which of Tom’s adventures would you have joined?",
};
const movies = [
  [
    "inception",
    "Inception",
    "Which scene would you love to see on a big screen again?",
  ],
  [
    "little-women",
    "Little Women",
    "Which moment changed how you felt about one of the sisters?",
  ],
  [
    "interstellar",
    "Interstellar",
    "When did the music do more for you than the dialogue?",
  ],
  [
    "pride-and-prejudice",
    "Pride and Prejudice",
    "Which scene captures the spirit of the book best?",
  ],
  ["parasite", "Parasite", "What detail did you notice on a second watch?"],
  ["arrival", "Arrival", "Which question did you take home from this movie?"],
  [
    "the-truman-show",
    "The Truman Show",
    "At what point would you start to suspect something?",
  ],
  [
    "spirited-away",
    "Spirited Away",
    "Which place in this world would you most like to explore?",
  ],
];
const films = movies.map(([slug, title, prompt]) => ({
  id: "movie-" + slug,
  medium: "movie" as const,
  title,
  prompt,
}));
export const starters: (Title & { prompt: string })[] = catalog.flatMap(
  (book, i) => {
    const entry = {
      id: "book-" + book.id,
      title: book.title,
      medium: "book" as const,
      prompt: questions[book.id],
    };
    return films[i] ? [entry, films[i]] : [entry];
  },
);
export function promptFor(room: Title) {
  return (
    starters.find((t) => t.id === room.id)?.prompt ??
    (room.medium === "book"
      ? "What stayed with you after you closed the book?"
      : "Which scene are you still thinking about?")
  );
}
