import { session, Invalid } from "../../server";
import { readBody, validWrite } from "../../request";
import { limitWrites } from "../../activity";
import { directory, conversation, write } from "../../discuss/service";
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
async function handle(req: Request, post: boolean) {
  if (post && !validWrite(req)) return send({ error: "Invalid request." }, 403);
  const sessionData = await session();
  if (sessionData?.kind !== "member")
    return send(
      { error: "Sign in and finish your profile to join discussions." },
      sessionData ? 403 : 401,
    );
  const member = sessionData.profile;
  try {
    if (!post) {
      const params = new URL(req.url).searchParams;
      return send(
        params.has("room")
          ? await conversation(member, params)
          : await directory(member, params),
      );
    }
    const b = await readBody(req);
    if (!b) return send({ error: "Request too large." }, 413);
    if (
      !(await limitWrites(
        member.me,
        b.kind === "post"
          ? "comment"
          : b.kind === "report"
            ? "challenge"
            : "discussionAction",
      ))
    )
      return send({ error: "Too many changes. Try again in a minute." }, 429);
    return send(await write(member, b));
  } catch (e) {
    if (e instanceof Invalid) return send({ error: e.message }, 400);
    if (e instanceof SyntaxError)
      return send({ error: "Invalid request." }, 400);
    throw e;
  }
}
export const GET = (req: Request) => handle(req, false);
export const POST = (req: Request) => handle(req, true);
