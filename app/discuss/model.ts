export type Medium = "book" | "movie";
export type Title = { id: string; medium: Medium; title: string };
export type Room = Title & { count: number };
export type Card = Room & {
  preview: string | null;
  time: number | null;
  handle: string | null;
};
export type Directory = { rooms: Card[]; more: boolean };
export type Message = {
  id: string;
  author: { id: string; name: string; handle: string; avatar: string };
  text: string;
  spoiler: boolean;
  replyTo: string | null;
  parentHandle: string | null;
  parentText: string | null;
  time: number;
  likes: number;
  liked: boolean;
  reported: boolean;
};
export type Conversation = {
  room: Room;
  messages: Message[];
  more: boolean;
  focus: Message | null;
};
export const titleLimit = 100,
  messageLimit = 1000,
  pageSize = 24;
