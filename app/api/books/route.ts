import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bookshelf } from "@/db/schema";
import { catalog, statuses } from "../../books/catalog";
import { session, Invalid } from "../../server";
import { readBody, validWrite } from "../../request";
import { limitWrites } from "../../activity";

export const dynamic = "force-dynamic";
function send(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(status === 429
        ? { "Retry-After": String(60 - (Math.floor(Date.now() / 1000) % 60)) }
        : {}),
    },
  });
}

async function shelf(req: Request, write: boolean) {
  if (write && !validWrite(req))
    return send({ error: "Invalid request." }, 403);
  const s = await session();
  if (s?.kind !== "member")
    return send(
      { error: "Sign in and finish your profile to use your shelf." },
      s ? 403 : 401,
    );
  const user = s.profile.me,
    db = getDb();
  if (write) {
    try {
      const body = await readBody(req);
      if (!body) return send({ error: "Request too large." }, 413);
      const book = catalog.find((entry) => entry.id === body.book)?.id;
      const status = statuses.find((item) => item === body.status);
      if (body.kind !== "shelf" || !book || (!status && body.status !== null))
        return send({ error: "Choose a book and a reading status." }, 400);
      if (!(await limitWrites(user, "shelf")))
        return send({ error: "Too many changes. Try again in a minute." }, 429);
      if (status) {
        await db
          .insert(bookshelf)
          .values({ user, book, status })
          .onConflictDoUpdate({
            target: [bookshelf.user, bookshelf.book],
            set: { status },
          })
          .run();
      } else {
        await db
          .delete(bookshelf)
          .where(and(eq(bookshelf.user, user), eq(bookshelf.book, book)))
          .run();
      }
    } catch (e) {
      if (e instanceof Invalid || e instanceof SyntaxError)
        return send({ error: "Invalid request." }, 400);
      throw e;
    }
  }
  const rows = await db
    .select({ book: bookshelf.book, status: bookshelf.status })
    .from(bookshelf)
    .where(eq(bookshelf.user, user));
  return send({
    shelf: Object.fromEntries(rows.map((row) => [row.book, row.status])),
  });
}
export const GET = (req: Request) => shelf(req, false);
export const POST = (req: Request) => shelf(req, true);
