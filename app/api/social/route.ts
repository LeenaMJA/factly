import { session, register, readFeed, change, Invalid } from "../../server";
export const dynamic = "force-dynamic";
const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const signIn = () => respond({ error: "Please sign in." }, 401);
const join = () => respond({ error: "Create your Factly account first." }, 403);
export async function GET() {
  const s = await session();
  if (!s) return signIn();
  if (s.kind !== "member") return join();
  return respond(await readFeed(s.profile));
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return respond({ error: "Invalid request" }, 403);
  const s = await session();
  if (!s) return signIn();
  try {
    const raw = await req.text();
    if (raw.length > 6000) return respond({ error: "Post too long." }, 400);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Invalid("Missing post.");
    if (s.kind === "register") {
      if (body.kind !== "register") return join();
      await register(s.owner, body);
      return respond({ registered: true }, 201);
    }
    if (body.kind === "register") return respond({ registered: true });
    await change(s.profile, body);
    const updated = await session();
    return updated?.kind === "member"
      ? respond(await readFeed(updated.profile))
      : signIn();
  } catch (e) {
    if (e instanceof Invalid || e instanceof SyntaxError)
      return respond({ error: e.message }, 400);
    throw e;
  }
}
