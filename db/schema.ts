import {
  sqliteTable,
  integer,
  text,
  primaryKey,
  index,
} from "drizzle-orm/sqlite-core";

export const members = sqliteTable("members", {
  id: text().primaryKey(),
  owner: text().notNull().unique(),
  name: text().notNull(),
  handle: text().notNull().unique(),
  bio: text().notNull(),
  avatar: text().notNull(),
  registered: integer({ mode: "boolean" }).notNull().default(false),
  interests: text({ mode: "json" }).$type<string[]>(),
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
