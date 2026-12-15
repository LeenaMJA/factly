import { session, readFeed, change, Invalid } from "../../server";
export const dynamic = "force-dynamic";
const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET() {
  return respond(await readFeed(await session()));
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return respond({ error: "Invalid request" }, 403);
  const s = await session();
  if (!s.me) return respond({ error: "Please sign in." }, 401);
  try {
    const raw = await req.text();
    if (raw.length > 6000) return respond({ error: "Post too long." }, 400);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Invalid("Missing post.");
    await change(s, body);
    return respond(await readFeed(await session()));
  } catch (e) {
    if (e instanceof Invalid || e instanceof SyntaxError)
      return respond({ error: e.message }, 400);
    throw e;
  }
}
