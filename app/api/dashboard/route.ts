import { env } from "cloudflare:workers";
import { session } from "../../server";
import { DAY } from "../../activity";
import { pageSize, type Report } from "../../dashboard/report";

export const dynamic = "force-dynamic";
const send = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: Request) {
  const s = await session();
  if (!s) return send({ error: "Sign in to continue." }, 401);
  // FACTLY_EDITOR is the sole owner account. A public handle never grants access.
  if (s.kind !== "member" || !s.profile.editor)
    return send({ error: "Owner access required." }, 403);
  const db = env.DB;
  if (!db) return send({ error: "Dashboard unavailable." }, 503);
  const opts = new URL(req.url).searchParams;
  const days = [7, 30, 90].find((d) => String(d) === opts.get("days")) ?? 30;
  const page = Math.min(
    100000,
    Math.max(1, Math.trunc(Number(opts.get("page")) || 1)),
  );
  const q = (opts.get("q") ?? "")
    .trim()
    .replace(/^@/, "")
    .slice(0, 40)
    .toLowerCase();
  const order =
    opts.get("sort") === "active" ? "last DESC, handle" : "joined DESC, handle";
  const asOf = Date.now(),
    start = (Math.floor(asOf / DAY) - days + 1) * DAY;
  const filter =
    "m.registered=1 AND (instr(m.handle,?1)>0 OR instr(lower(m.name),?1)>0)";
  const totals = [
    "likes",
    "saves",
    "replies",
    "shares",
    "follows",
    "submissions",
    "trivia",
  ]
    .map((c) => "coalesce(sum(d." + c + "),0) AS " + c)
    .join(", ");
  // Only fixed SQL fragments are interpolated. No identifiers, emails, private choices,
  // post IDs or free text from the social tables leave the server.
  const [head, summary, users, dates, sources, list, count] = await db.batch<
    Record<string, number | string | null>
  >([
    db
      .prepare(
        `WITH cohort AS (
 SELECT m.id,m.joined,
 min(d.firstSaveOrComment) AS first,
 min(CASE WHEN d.firstSaveOrComment<=m.joined+604800000 THEN d.day END) firstDay,
 max(CASE WHEN d.firstSaveOrComment<=m.joined+604800000 THEN d.day END) lastDay
 FROM members m LEFT JOIN member_daily d ON d.user=m.id AND d.day>=?1-604800000 AND d.day<=m.joined+604800000
 WHERE m.registered=1 AND m.joined>=?1-604800000 GROUP BY m.id)
 SELECT (SELECT count(*) FROM members WHERE registered=1) total,count(CASE WHEN joined>=?1 THEN 1 END) signups,
 count(CASE WHEN joined>=?1-86400000 AND joined<=?2 AND first<=joined+86400000 THEN 1 END) early,
 count(CASE WHEN joined>=?1-86400000 AND joined<=?2 THEN 1 END) eligible,
 count(CASE WHEN joined<=?3 AND firstDay<lastDay THEN 1 END) returned,
 count(CASE WHEN joined<=?3 THEN 1 END) fullWeek FROM cohort`,
      )
      .bind(start, asOf - DAY, asOf - 7 * DAY),
    db
      .prepare(
        `SELECT count(distinct d.user) active, count(distinct CASE WHEN d.submissions>0 THEN d.user END) creators, ${totals}
 FROM member_daily d JOIN members m ON m.id=d.user WHERE m.registered=1 AND d.day>=?`,
      )
      .bind(start),
    db
      .prepare(
        `SELECT (joined/86400000)*86400000 AS day,count(*) signups FROM members
 WHERE registered=1 AND joined>=? GROUP BY day`,
      )
      .bind(start),
    db
      .prepare(
        `SELECT d.day,count(*) active FROM member_daily d JOIN members m ON d.user=m.id WHERE m.registered=1 AND d.day>=? GROUP BY d.day`,
      )
      .bind(start),
    db
      .prepare(
        `SELECT channel AS name,count(*) AS value FROM members WHERE registered=1 AND joined>=? GROUP BY channel ORDER BY value DESC`,
      )
      .bind(start),
    db
      .prepare(
        `SELECT m.handle,m.name,m.avatar,m.joined,m.channel, (SELECT max(last) FROM member_daily WHERE user=m.id) AS last,
 count(d.day) activeDays, ${totals} FROM members m LEFT JOIN member_daily d ON m.id=d.user AND d.day>=?2
 WHERE ${filter} GROUP BY m.id ORDER BY ${order} LIMIT ?3 OFFSET ?4`,
      )
      .bind(q, start, pageSize, (page - 1) * pageSize),
    db
      .prepare("SELECT count(*) AS hits FROM members m WHERE " + filter)
      .bind(q),
  ]);
  const trend = Array.from({ length: days }, (_, i) => {
    const day = start + i * DAY;
    return {
      day,
      signups: Number(users.results.find((r) => r.day === day)?.signups ?? 0),
      active: Number(dates.results.find((r) => r.day === day)?.active ?? 0),
    };
  });
  const report: Report = {
    asOf,
    days,
    page,
    trend,
    matches: Number(count.results[0].hits),
    overview: {
      ...head.results[0],
      ...summary.results[0],
    } as Report["overview"],
    channels: sources.results as Report["channels"],
    accounts: list.results as Report["accounts"],
  };
  return send(report);
}
