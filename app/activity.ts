import { getDb } from "@/db";
import { daily, limits } from "@/db/schema";
import { sql, lt } from "drizzle-orm";

export const DAY = 86_400_000;
type Metric =
  | "likes"
  | "saves"
  | "replies"
  | "shares"
  | "follows"
  | "trivia"
  | "submissions"
  | "visit";

export function activity(user: string, metric: Metric, time: number) {
  const day = Math.floor(time / DAY) * DAY;
  const first = metric === "saves" || metric === "replies" ? time : null;
  const count = metric === "visit" ? {} : { [metric]: 1 };
  const entry = getDb()
    .insert(daily)
    .values({ user, day, last: time, firstSaveOrComment: first, ...count });
  // One visible feed visit per day. Refreshes never inflate the totals.
  if (metric === "visit") return entry.onConflictDoNothing();
  return entry.onConflictDoUpdate({
    target: [daily.user, daily.day],
    set: {
      [metric]: sql`${daily[metric]}+1`,
      last: sql`max(${daily.last},${time})`,
      ...(first
        ? {
            firstSaveOrComment: sql`coalesce(${daily.firstSaveOrComment},${first})`,
          }
        : {}),
    },
  });
}

// Upsert and check the counter in the same D1 statement. One row per account and class.
export async function limitWrites(id: string, kind: unknown) {
  const [category, cap] =
    kind === "createGroup"
      ? (["createGroup", 4] as const)
      : kind === "joinGroup"
        ? (["joinGroup", 10] as const)
        : kind === "register"
          ? (["join", 8] as const)
          : kind === "comment" || kind === "challenge"
            ? (["discussion", 8] as const)
            : kind === "submit"
              ? (["publish", 3] as const)
              : kind === "profile" ||
                  kind === "interests" ||
                  kind === "appearance"
                ? (["settings", 10] as const)
                : kind === "visit"
                  ? (["visit", 20] as const)
                  : (["social", 60] as const);
  const key = category + ":" + id,
    window = Math.floor(Date.now() / 60000);
  const db = getDb();
  const [row] = await db
    .insert(limits)
    .values({ key, window, count: 1 })
    .onConflictDoUpdate({
      target: limits.key,
      set: {
        count: sql`case when ${limits.window}=${window} then ${limits.count}+1 else 1 end`,
        window,
      },
    })
    .returning({ count: limits.count });
  if (row.count === 1 && (category === "join" || Math.random() < 0.02)) {
    await db
      .delete(limits)
      .where(lt(limits.window, window - 1440))
      .run();
  }
  return row.count <= cap;
}
