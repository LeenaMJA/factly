import { env } from "cloudflare:workers";
import { getDb } from "@/db";
import {
  discussionMessages,
  discussionRooms,
  discussionLikes,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { Invalid } from "../server";
import { activity } from "../activity";
import { starters } from "./starters";
import {
  messageLimit,
  titleLimit,
  pageSize,
  type Title,
  type Room,
  type Message,
  type Card,
  type Conversation,
  type Directory,
} from "./model";

type Account = { me: string; editor: boolean };
type Body = Record<string, unknown>;
const db = () => env.DB!;
function check(
  ok: unknown,
  msg = "This discussion isn’t available.",
): asserts ok {
  if (!ok) throw new Invalid(msg);
}
function key(value: unknown) {
  check(typeof value === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(value));
  return value;
}
function clean(v: unknown, max: number) {
  check(typeof v === "string", "Enter a title and a message.");
  const text = v.trim();
  check(
    text.length &&
      text.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/u.test(
        text,
      ),
    "Check the length and content of your post.",
  );
  return text;
}
function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘']/g, "")
    .replace(/[\s‐‑–—-]+/g, " ")
    .trim();
}
const defaults = starters.map(({ id, title, medium }) => ({
  id,
  title,
  medium,
  search: normalize(title),
}));
const baseTitles = JSON.stringify(defaults);
async function forTitle(b: Body): Promise<Title> {
  const medium = b.medium;
  check(medium === "book" || medium === "movie", "Choose Book or Movie.");
  const title = clean(b.title, titleLimit).replace(/\s+/g, " ");
  check(/[\p{L}\p{N}]/u.test(title), "Enter a book or movie title.");
  const search = normalize(title);
  const preset = defaults.find(
    (r) => r.medium === medium && r.search === search,
  );
  if (preset) return preset;
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(search),
  );
  const id =
    medium +
    "-" +
    Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  return { id, title, medium };
}
async function findRoom(value: unknown): Promise<Room> {
  const id = key(value);
  const record = await db()
    .prepare(
      `SELECT id,title,medium,
    (SELECT count(*) FROM discussion_messages m WHERE m.room=r.id) AS count
    FROM discussion_rooms r WHERE r.id=?`,
    )
    .bind(id)
    .first<Room>();
  if (record) return record;
  const preset = defaults.find((r) => r.id === id);
  check(preset);
  return { id, title: preset.title, medium: preset.medium, count: 0 };
}
function offset(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 0);
  check(
    Number.isSafeInteger(page) && page >= 0 && page < 100000,
    "Invalid page.",
  );
  return page * pageSize;
}
export async function directory(
  { me }: Account,
  params: URLSearchParams,
): Promise<Directory> {
  const medium = params.get("medium") ?? "",
    query = params.get("q") ?? "";
  check(
    ["", "book", "movie"].includes(medium) && query.length <= titleLimit,
    "Check your filters.",
  );
  // Unioning the catalog at read time keeps empty titles out of the database.
  const { results } = await db()
    .prepare(
      `WITH titles AS (
     SELECT id,title,medium,search,-1 AS position FROM discussion_rooms
     UNION ALL
     SELECT json_extract(j.value,'$.id'),json_extract(j.value,'$.title'),json_extract(j.value,'$.medium'),json_extract(j.value,'$.search'),j.key
     FROM json_each(?1) j WHERE NOT EXISTS(SELECT 1 FROM discussion_rooms r WHERE r.id=json_extract(j.value,'$.id'))
  )
  SELECT t.id,t.title,t.medium,m.time,u.handle,
    CASE WHEN m.spoiler=0 THEN substr(m.text,1,160) ELSE NULL END AS preview,
    (SELECT count(*) FROM discussion_messages n WHERE n.room=t.id) AS count
  FROM titles t LEFT JOIN discussion_messages m ON m.id=(
    SELECT id FROM discussion_messages l WHERE l.room=t.id ORDER BY l.time DESC,l.id DESC LIMIT 1)
  LEFT JOIN members u ON u.id=m.user
  WHERE (?2='' OR t.medium=?2) AND instr(t.search,?3)>0
    AND (?4=0 OR EXISTS(SELECT 1 FROM discussion_messages p WHERE p.user=?5 AND p.room=t.id))
  ORDER BY m.time DESC,t.position,t.id LIMIT ?6 OFFSET ?7`,
    )
    .bind(
      baseTitles,
      medium,
      normalize(query),
      Number(params.get("mine") === "1"),
      me,
      pageSize + 1,
      offset(params),
    )
    .all<Card>();
  return { rooms: results.slice(0, pageSize), more: results.length > pageSize };
}
type MessageRow = Omit<Message, "author"> &
  Message["author"] & { user: string };
async function messages(s: Account, room: string, skip: number, focus: string) {
  const { results } = await db()
    .prepare(
      `SELECT m.id,m.user,m.text,m.reply_to AS replyTo,m.time,m.spoiler,
     u.name,u.handle,u.avatar,parentUser.handle AS parentHandle,
     CASE WHEN p.spoiler=0 THEN substr(p.text,1,100) ELSE NULL END AS parentText,
     (SELECT count(*) FROM discussion_likes l WHERE l.message=m.id) AS likes,
     EXISTS(SELECT 1 FROM discussion_likes l WHERE l.message=m.id AND l.user=?1) AS liked,
     (?2=1 AND m.flagged IS NOT NULL) AS reported
     FROM discussion_messages m JOIN members u ON u.id=m.user
     LEFT JOIN discussion_messages p ON p.id=m.reply_to
     LEFT JOIN members parentUser ON parentUser.id=p.user
     WHERE m.room=?3 AND (?4='' OR m.id=?4)
     ORDER BY m.time DESC,m.id DESC LIMIT ?5 OFFSET ?6`,
    )
    .bind(s.me, Number(s.editor), room, focus, pageSize + 1, skip)
    .all<MessageRow>();
  return results.map(
    ({ user, name, handle, avatar, liked, spoiler, reported, ...row }) => ({
      ...row,
      author: { id: user, name, handle, avatar },
      liked: !!liked,
      spoiler: !!spoiler,
      reported: !!reported,
    }),
  );
}
export async function conversation(
  s: Account,
  params: URLSearchParams,
): Promise<Conversation> {
  const room = await findRoom(params.get("room"));
  const focus = params.get("focus");
  const rows = await messages(s, room.id, offset(params), "");
  const entries = rows.slice(0, pageSize);
  const pinned = focus
    ? (entries.find((m) => m.id === focus) ??
      (await messages(s, room.id, 0, key(focus)))[0])
    : null;
  return {
    room,
    messages: entries,
    more: rows.length > pageSize,
    focus: pinned ?? null,
  };
}
async function findMessage(value: unknown) {
  const row = await db()
    .prepare("SELECT id,user,room,spoiler FROM discussion_messages WHERE id=?")
    .bind(key(value))
    .first<{ id: string; user: string; room: string; spoiler: number }>();
  check(row, "This message is no longer available.");
  return row;
}
export async function write(s: Account, b: Body) {
  const user = s.me,
    time = Date.now(),
    orm = getDb();
  if (b.kind === "post") {
    const text = clean(b.text, messageLimit);
    check(
      b.spoiler === undefined || typeof b.spoiler === "boolean",
      "Check the spoiler setting.",
    );
    const room =
      b.room === undefined ? await forTitle(b) : await findRoom(b.room);
    const parent = b.replyTo == null ? null : await findMessage(b.replyTo);
    check(
      !parent || parent.room === room.id,
      "Reply in the original discussion.",
    );
    const id = crypto.randomUUID();
    await orm.batch([
      orm
        .insert(discussionRooms)
        .values({
          id: room.id,
          medium: room.medium,
          title: room.title,
          search: normalize(room.title),
        })
        .onConflictDoNothing(),
      orm
        .insert(discussionMessages)
        .values({
          id,
          user,
          room: room.id,
          text,
          spoiler: b.spoiler === true || !!parent?.spoiler,
          replyTo: parent?.id ?? null,
          time,
        }),
      activity(user, "replies", time),
    ]);
    return { room: room.id, id };
  }
  const message = await findMessage(b.id);
  const id = message.id;
  if (b.kind === "like") {
    check(typeof b.liked === "boolean", "Choose like or unlike.");
    if (b.liked) {
      const result = await orm
        .insert(discussionLikes)
        .values({ message: id, user })
        .onConflictDoNothing()
        .run();
      if (result.meta.changes === 1) await activity(user, "likes", time).run();
    } else {
      await db()
        .prepare("DELETE FROM discussion_likes WHERE message=? AND user=?")
        .bind(id, user)
        .run();
    }
  } else if (b.kind === "remove") {
    check(
      s.editor || message.user === user,
      "You can only delete your own messages.",
    );
    await db().batch([
      db().prepare("DELETE FROM discussion_messages WHERE id=?").bind(id),
      db()
        .prepare(
          "DELETE FROM discussion_rooms WHERE id=?1 AND NOT EXISTS(SELECT 1 FROM discussion_messages WHERE room=?1)",
        )
        .bind(message.room),
    ]);
  } else if (b.kind === "report" || b.kind === "dismiss") {
    check(
      b.kind === "report" ? user !== message.user : s.editor,
      "You can’t do that.",
    );
    await orm
      .update(discussionMessages)
      .set({
        flagged:
          b.kind === "report"
            ? sql`coalesce(${discussionMessages.flagged},${time})`
            : null,
      })
      .where(eq(discussionMessages.id, id))
      .run();
  } else throw new Invalid("Unknown discussion action.");
  return { ok: true };
}
