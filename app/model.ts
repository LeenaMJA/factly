import facts from "./facts.json";
export const topics: Record<string, string> = {
  Space: "🪐",
  Animals: "🐾",
  Science: "🧬",
  History: "🏛️",
  Earth: "🌎",
  Food: "🥑",
  Culture: "🎨",
};
export const avatars = [
  "🌱",
  "🐙",
  "🪐",
  "🌻",
  "🦊",
  "🦉",
  "🍓",
  "🐳",
  "🦋",
  "🌵",
  "🐸",
  "🐝",
];
export type Person = {
  id: string;
  name: string;
  handle: string;
  bio: string;
  avatar: string;
};
export type Fact = {
  id: string;
  author: string;
  topic: string;
  text: string;
  source: string;
  url: string;
  title: string;
  note: string;
  time: number;
  status: string;
  photo?: { image: string; alt: string; credit: string; url: string };
};
export type Activity = {
  user: string;
  target: string;
  kind: string;
  time: number;
};
export type Reply = Omit<Activity, "kind"> & { id: string; text: string };
export type Feed = {
  me: string;
  editor: boolean;
  interests: string[] | null;
  seen: number;
  people: Person[];
  posts: Fact[];
  actions: Activity[];
  comments: Reply[];
  challenges: Reply[];
  hidden: string[];
};
export const authors: Person[] = [
  [
    "Maya Chen",
    "mayadives",
    "Ocean life, tide pools and things with tentacles.",
  ],
  ["Leo Brooks", "orbitingLeo", "My telescope takes up most of my apartment."],
  [
    "Nora Ellis",
    "thenora",
    "Digging through the archives for very old gossip.",
  ],
  ["Sam Rivera", "samoutside", "Looking up at clouds, usually."],
  ["Olivia Scott", "oliveeats", "Curious about everything in my pantry."],
  ["Eli Patel", "eliexplains", "Small experiments and very big questions."],
  ["Sofia Reyes", "sofiaart", "I always read the little labels in museums."],
  ["Max Ellis", "maxinmotion", "Outdoors with a camera."],
  ["Mo King", "moknows", "Birdwatcher and collector of odd details."],
  ["Jon Bell", "jonbell", "History buff with a soft spot for space."],
].map(([name, handle, bio], i) => ({
  id: "editorial" + i,
  name,
  handle: handle.toLowerCase(),
  bio,
  avatar: "/people/" + (i + 1) + ".jpg",
}));
const release = Date.parse("2026-12-15T09:00:00Z");
export const starter: Fact[] = facts.map((post, i) => ({
  ...post,
  id: "fact" + (i + 1),
  status: "published",
  author: authors[[0, 1, 2, 3, 4, 0, 6, 5, 3, 9, 2, 4, 6, 7, 5, 8, 4, 1][i]].id,
  time:
    release -
    [
      15, 82, 140, 240, 287, 391, 520, 604, 722, 916, 1112, 1200, 1377, 1640,
      1930, 2090, 2322, 2520,
    ][i] *
      60000,
}));
const discussion = [
  [
    "Three hearts and I’m still stuck on the blue blood. 🐙",
    "I went straight to the section about camouflage.",
    "Is there a good aquarium where I can see one up close?",
  ],
  [
    "Imagine having a birthday before finishing one spin.",
    "So glad someone explained which kind of day!",
  ],
  ["I really want to know if he got his refund."],
  ["Clouds have never looked heavier."],
  ["Suddenly the price of vanilla makes sense."],
  ["I need snack pockets in everything I own now.", "The little paws!"],
  ["I’ve walked past this print a hundred times and missed it."],
  ["My upstairs neighbors are living in the future."],
  ["Adding this to my list of things I wish I could see."],
  ["See you later, Moon 🌙"],
  ["What did the postage stamp look like?"],
  ["My fruit salad needs a new name."],
  ["I wonder what the audience sounded like."],
  ["Well, that changes my answer to a trivia question."],
  ["Trying to explain this to my kids tonight."],
  ["I could watch them for hours."],
  ["The little kernels at the bottom finally make sense."],
  ["Probably the most beautiful sunset I've seen."],
];
const starterComments = starter.flatMap((p, i) =>
  discussion[i].map((text, j) => ({
    id: p.id + "-" + j,
    text,
    time: p.time + 60000 * (j + 1),
    user: authors[(authors.findIndex((u) => u.id === p.author) + j + 3) % 10]
      .id,
    target: p.id,
  })),
);
const starterActions = starter.flatMap((p, i) =>
  authors
    .filter((u) => u.id !== p.author)
    .flatMap((u, j) =>
      ["like", "repost"]
        .filter((k, l) =>
          l === 0 ? j < 9 - (i % 6) : (j + i * 5) % 9 < (i + 2) % 4,
        )
        .map((kind) => ({
          kind,
          target: p.id,
          user: u.id,
          time: p.time + 30000,
        })),
    ),
);
export const sample: Feed = {
  me: "",
  editor: false,
  interests: null,
  seen: 0,
  people: authors,
  posts: starter,
  actions: starterActions,
  comments: starterComments,
  challenges: [],
  hidden: [],
};
export const signIn = "/signin-with-chatgpt?return_to=%2F";
export const signOut = "/signout-with-chatgpt?return_to=%2F";
