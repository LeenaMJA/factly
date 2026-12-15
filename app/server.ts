import { env } from "cloudflare:workers";
import { getDb } from "@/db";
import {
  members,
  actions,
  comments,
  posts,
  challenges,
  hidden,
} from "@/db/schema";
import { getChatGPTUser } from "./chatgpt-auth";
import { and, asc, desc, eq, ne, or } from "drizzle-orm";
import {
  authors,
  avatars,
  starter,
  topics,
  type Feed,
  type Person,
} from "./model";

export class Invalid extends Error {}
function check(ok: unknown, msg = "That action isn't available."): asserts ok {
  if (!ok) throw new Invalid(msg);
}
function plain(v: unknown, max: number, min = 1) {
  check(typeof v === "string", "Missing text.");
  const clean = v.trim().replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");
  check(
    clean.length >= min && clean.length <= max,
    "Please use " + min + " to " + max + " characters.",
  );
  return clean;
}
function source(input: unknown) {
  let url: URL;
  try {
    url = new URL(plain(input, 1000));
  } catch {
    throw new Invalid("Enter a valid source URL starting with https://.");
  }
  check(
    url.protocol === "https:" &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port,
    "Please use a public HTTPS link.",
  );
  return url.href;
}
const profileFields = {
  id: members.id,
  name: members.name,
  handle: members.handle,
  bio: members.bio,
  avatar: members.avatar,
};
export async function session() {
  const identity = await getChatGPTUser();
  if (!identity) return { me: "", editor: false, seen: 0, interests: null };
  const db = getDb();
  const editor =
    !!env.FACTLY_EDITOR &&
    identity.email.trim().toLowerCase() ===
      env.FACTLY_EDITOR.trim().toLowerCase();
  const own = eq(members.owner, identity.userId);
  let member = await db.select().from(members).where(own).get();
  if (!member) {
    const id = crypto.randomUUID();
    await db
      .insert(members)
      .values({
        id,
        owner: identity.userId,
        name: "Curious Sprout",
        handle: "bud_" + id.slice(0, 7),
        avatar: avatars[0],
        bio: "",
      })
      .onConflictDoNothing()
      .run();
    member = await db.select().from(members).where(own).get();
  }
  if (!member) throw new Error("Could not load profile");
  return {
    me: member.id,
    editor,
    seen: member.seen,
    interests: member.interests,
  };
}
type Session = Awaited<ReturnType<typeof session>>;
export async function readFeed(s: Session): Promise<Feed> {
  const db = getDb();
  const [people, submissions, reactions, replies, removed, flags] =
    await Promise.all([
      db.select(profileFields).from(members).all(),
      db
        .select()
        .from(posts)
        .where(
          or(
            eq(posts.status, "published"),
            eq(posts.author, s.me),
            s.editor ? eq(posts.status, "pending") : undefined,
          ),
        )
        .orderBy(desc(posts.time))
        .all(),
      db
        .select()
        .from(actions)
        .where(or(ne(actions.kind, "save"), eq(actions.user, s.me)))
        .all(),
      db.select().from(comments).orderBy(asc(comments.time)).all(),
      db.select().from(hidden).all(),
      s.editor ? db.select().from(challenges).all() : Promise.resolve([]),
    ]);
  const muted = removed.map((h) => h.id);
  const postList = submissions.map((p) => ({
    ...p,
    title: new URL(p.url).hostname,
    source: new URL(p.url).hostname.replace(/^www\./, ""),
  }));
  const published = new Set(
    [...postList, ...starter]
      .filter((p) => p.status === "published" && !muted.includes(p.id))
      .map((p) => p.id),
  );
  return {
    ...s,
    people,
    posts: postList,
    actions: reactions.filter(
      (a) => a.kind === "follow" || published.has(a.target),
    ),
    comments: replies.filter((c) => published.has(c.target)),
    hidden: muted,
    challenges: flags,
  };
}

export async function change(s: Session, body: Record<string, unknown>) {
  const db = getDb();
  const user = s.me,
    kind = plain(body.kind, 20),
    time = Date.now(),
    id = crypto.randomUUID();
  check(user, "Sign in to continue.");
  if (kind === "interests") {
    const picks = body.interests;
    check(
      Array.isArray(picks) &&
        picks.length <= Object.keys(topics).length &&
        picks.every((t) => typeof t === "string" && Object.hasOwn(topics, t)) &&
        new Set(picks).size === picks.length,
      "Choose topics from the list.",
    );
    await db
      .update(members)
      .set({ interests: picks })
      .where(eq(members.id, user))
      .run();
    return;
  }
  if (kind === "profile") {
    const handle = plain(body.handle, 20, 3).toLowerCase();
    check(
      /^[a-z0-9_]+$/.test(handle),
      "Use letters, numbers or underscores in your handle.",
    );
    const avatar = plain(body.avatar, 10);
    check(avatars.includes(avatar));
    const fields: Omit<Person, "id"> = {
      handle,
      avatar,
      name: plain(body.name, 32),
      bio: plain(body.bio, 160, 0),
    };
    check(
      !authors.some((a) => a.handle === handle) && handle !== "factly",
      "That handle is taken.",
    );
    try {
      await db.update(members).set(fields).where(eq(members.id, user)).run();
    } catch {
      throw new Invalid("Could not save this profile. Try a different handle.");
    }
    return;
  }
  if (kind === "seen") {
    await db
      .update(members)
      .set({ seen: time })
      .where(eq(members.id, user))
      .run();
    return;
  }
  if (kind === "submit") {
    const text = plain(body.text, 400, 15),
      topic = plain(body.topic, 30),
      url = source(body.url);
    check(Object.hasOwn(topics, topic), "Choose a topic.");
    const waiting = await db
      .select()
      .from(posts)
      .where(and(eq(posts.author, user), eq(posts.status, "pending")))
      .limit(10)
      .all();
    check(waiting.length < 10, "You already have ten facts awaiting review.");
    check(
      !waiting.some((p) => p.text === text),
      "This fact is already in review.",
    );
    await db
      .insert(posts)
      .values({ id, author: user, text, topic, url, time, status: "pending" })
      .run();
    return;
  }
  const target = plain(body.target, 70);
  if (kind === "removeReply") {
    await db
      .delete(comments)
      .where(
        and(
          eq(comments.id, target),
          s.editor ? undefined : eq(comments.user, user),
        ),
      )
      .run();
    return;
  }
  if (kind === "review") {
    check(s.editor);
    const approved = body.approve === true;
    const note = plain(body.note, 300, 8);
    check(
      !approved || body.checked === true,
      "Read and confirm the source first.",
    );
    const outcome = await db
      .update(posts)
      .set({ status: approved ? "published" : "returned", note, time })
      .where(and(eq(posts.id, target), eq(posts.status, "pending")))
      .returning()
      .all();
    check(outcome.length, "Someone already reviewed this fact.");
    return;
  }
  if (kind === "dismiss") {
    check(s.editor);
    await db.delete(challenges).where(eq(challenges.id, target)).run();
    return;
  }
  if (kind === "remove") {
    const post = await db
      .select()
      .from(posts)
      .where(eq(posts.id, target))
      .get();
    check(s.editor || post?.author === user);
    check(post || starter.some((p) => p.id === target));
    await db.batch([
      db.insert(hidden).values({ id: target }).onConflictDoNothing(),
      db.delete(posts).where(eq(posts.id, target)),
      db.delete(comments).where(eq(comments.target, target)),
      db.delete(challenges).where(eq(challenges.target, target)),
      db.delete(actions).where(eq(actions.target, target)),
    ]);
    return;
  }
  if (kind === "follow") {
    check(
      target !== user &&
        (authors.some((a) => a.id === target) ||
          (await db
            .select()
            .from(members)
            .where(eq(members.id, target))
            .get())),
    );
  } else {
    check(!(await db.select().from(hidden).where(eq(hidden.id, target)).get()));
    check(
      starter.some((p) => p.id === target) ||
        (await db
          .select()
          .from(posts)
          .where(and(eq(posts.id, target), eq(posts.status, "published")))
          .get()),
      "That fact is unavailable.",
    );
  }
  if (kind === "comment" || kind === "challenge") {
    const text = plain(body.text, 480);
    const table = kind === "comment" ? comments : challenges;
    await db.insert(table).values({ id, user, target, text, time }).run();
    return;
  }
  check(
    ["save", "like", "repost", "follow"].includes(kind) &&
      typeof body.active === "boolean",
  );
  if (body.active)
    await db
      .insert(actions)
      .values({ user, target, kind, time })
      .onConflictDoNothing()
      .run();
  else
    await db
      .delete(actions)
      .where(
        and(
          eq(actions.user, user),
          eq(actions.target, target),
          eq(actions.kind, kind),
        ),
      )
      .run();
}
