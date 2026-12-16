import type { Appearance } from "./appearance/settings";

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
  appearance: Appearance;
  seen: number;
  people: Person[];
  posts: Fact[];
  actions: Activity[];
  comments: Reply[];
  discussionAlerts: {
    room: string;
    message: string;
    time: number;
    label: string;
  }[];
  challenges: Reply[];
  hidden: string[];
};
export const signIn = "/signin-with-chatgpt?return_to=%2F";
export const signOut = "/signout-with-chatgpt?return_to=%2F";

export const channels = ["instagram", "tiktok", "club", "friends"] as const;
export function attribution(value: unknown) {
  return channels.find((channel) => channel === value) ?? "direct";
}
