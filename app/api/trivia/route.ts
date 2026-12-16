import { session, Invalid } from "../../server";
import { readBody, validWrite } from "../../request";
import { limitWrites } from "../../activity";
import { act, room, directory } from "../../trivia/service";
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
async function handle(req: Request, write: boolean) {
  if (write && !validWrite(req))
    return send({ error: "Invalid request." }, 403);
  const s = await session();
  if (!s || s.kind !== "member")
    return send(
      { error: "Sign in and create a profile to play." },
      s ? 403 : 401,
    );
  const me = s.profile.me;
  try {
    if (!write) {
      const id = new URL(req.url).searchParams.get("id");
      return send(id ? await room(me, id) : await directory(me));
    }
    const b = await readBody(req);
    if (!b) return send({ error: "Request too large." }, 413);
    const category =
      b.kind === "create"
        ? "createGroup"
        : b.kind === "join"
          ? "joinGroup"
          : "game";
    if (!(await limitWrites(me, category)))
      return send({ error: "Too many requests. Try again in a minute." }, 429);
    return send(await act(me, b));
  } catch (e) {
    if (e instanceof Invalid) return send({ error: e.message }, 400);
    if (e instanceof SyntaxError)
      return send({ error: "Invalid request." }, 400);
    throw e;
  }
}
export const GET = (req: Request) => handle(req, false);
export const POST = (req: Request) => handle(req, true);
