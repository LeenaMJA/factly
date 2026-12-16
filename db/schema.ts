import {
  type AnySQLiteColumn,
  sqliteTable,
  integer,
  text,
  primaryKey,
  index,
} from "drizzle-orm/sqlite-core";
import type { Appearance } from "../app/appearance/settings";

export const members = sqliteTable("members", {
  id: text().primaryKey(),
  owner: text().notNull().unique(),
  name: text().notNull(),
  handle: text().notNull().unique(),
  bio: text().notNull(),
  avatar: text().notNull(),
  joined: integer(),
  channel: text(),
  registered: integer({ mode: "boolean" }).notNull().default(false),
  interests: text({ mode: "json" }).$type<string[]>(),
  appearance: text({ mode: "json" }).$type<Appearance>(),
  seen: integer().notNull().default(0),
});
export const posts = sqliteTable(
  "posts",
  {
    id: text().primaryKey(),
    author: text().notNull(),
    text: text().notNull(),
    topic: text().notNull(),
    url: text().notNull(),
    note: text().notNull().default(""),
    status: text().notNull(),
    time: integer().notNull(),
  },
  (t) => [index("post_status").on(t.status, t.time)],
);
export const actions = sqliteTable(
  "actions",
  {
    user: text().notNull(),
    target: text().notNull(),
    kind: text().notNull(),
    time: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.user, t.target, t.kind] }),
    index("action_target").on(t.target, t.kind),
  ],
);
export const comments = sqliteTable(
  "comments",
  {
    id: text().primaryKey(),
    user: text().notNull(),
    target: text().notNull(),
    text: text().notNull(),
    time: integer().notNull(),
  },
  (t) => [index("replies").on(t.target, t.time)],
);
export const challenges = sqliteTable("challenges", {
  id: text().primaryKey(),
  user: text().notNull(),
  target: text().notNull(),
  text: text().notNull(),
  time: integer().notNull(),
});
export const hidden = sqliteTable("hidden", { id: text().primaryKey() });

// One row per member per active UTC date. No post IDs or private selections.
export const daily = sqliteTable(
  "member_daily",
  {
    user: text().notNull(),
    day: integer().notNull(),
    last: integer().notNull(),
    likes: integer().notNull().default(0),
    saves: integer().notNull().default(0),
    replies: integer().notNull().default(0),
    shares: integer().notNull().default(0),
    follows: integer().notNull().default(0),
    trivia: integer().notNull().default(0),
    submissions: integer().notNull().default(0),
    firstSaveOrComment: integer(),
  },
  (t) => [
    primaryKey({ columns: [t.user, t.day] }),
    index("activity_day").on(t.day),
  ],
);
export const limits = sqliteTable(
  "rate_limits",
  {
    key: text().primaryKey(),
    window: integer().notNull(),
    count: integer().notNull(),
  },
  (t) => [index("rate_window").on(t.window)],
);

// The server replaces a small, bounded group snapshot using a version check.
// Only the current game is retained. Never return raw state or the deck to clients.
export const games = sqliteTable(
  "trivia_groups",
  {
    id: text().primaryKey(),
    code: text().unique().notNull(),
    name: text().notNull(),
    listed: integer({ mode: "boolean" }).notNull().default(false),
    players: text().notNull(),
    state: text().notNull(),
    version: integer().notNull().default(1),
    updated: integer().notNull(),
  },
  (t) => [index("trivia_public").on(t.listed, t.updated)],
);

// A member's reading list is separate from public posts and activity metrics.
export const bookshelf = sqliteTable(
  "bookshelf",
  {
    user: text()
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    book: text().notNull(),
    status: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.user, t.book] })],
);

// An adaptation and its book get separate rooms. A normalized title key
// determines the same room ID for concurrent creators.
export const discussionRooms = sqliteTable("discussion_rooms", {
  id: text().primaryKey(),
  medium: text().notNull(),
  title: text().notNull(),
  search: text().notNull(),
});
export const discussionMessages = sqliteTable(
  "discussion_messages",
  {
    id: text().primaryKey(),
    room: text()
      .notNull()
      .references(() => discussionRooms.id, { onDelete: "cascade" }),
    user: text()
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    text: text().notNull(),
    spoiler: integer({ mode: "boolean" }).notNull().default(false),
    replyTo: text("reply_to").references(
      (): AnySQLiteColumn => discussionMessages.id,
      { onDelete: "set null" },
    ),
    time: integer().notNull(),
    flagged: integer(),
  },
  (t) => [
    index("discussion_recent").on(t.room, t.time, t.id),
    index("discussion_member").on(t.user, t.room),
    index("discussion_replies").on(t.replyTo, t.time),
    index("discussion_flags").on(t.flagged),
  ],
);
export const discussionLikes = sqliteTable(
  "discussion_likes",
  {
    message: text()
      .notNull()
      .references(() => discussionMessages.id, { onDelete: "cascade" }),
    user: text()
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.message, t.user] })],
);
