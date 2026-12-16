import { session, register, readFeed, change, Invalid } from "../../server";
import { activity, limitWrites } from "../../activity";
export const dynamic = "force-dynamic";
const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(status === 429
        ? { "Retry-After": String(60 - (Math.floor(Date.now() / 1000) % 60)) }
        : {}),
    },
  });
const signIn = () => respond({ error: "Please sign in." }, 401);
const join = () => respond({ error: "Create your Factly account first." }, 403);
export async function GET() {
  const s = await session();
  if (!s) return signIn();
  if (s.kind !== "member") return join();
  return respond(await readFeed(s.profile));
}

async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw new Invalid("Missing data.");
  const decoder = new TextDecoder();
  let size = 0,
    raw = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      return null;
    }
    raw += decoder.decode(value, { stream: true });
  }
  const body = JSON.parse(raw + decoder.decode());
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.kind !== "string"
  )
    throw new Invalid("Invalid request.");
  return body as Record<string, unknown>;
}

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    (site && site !== "same-origin") ||
    (origin !== null && origin !== new URL(req.url).origin) ||
    (!origin && site !== "same-origin")
  )
    return respond({ error: "Invalid request" }, 403);
  const s = await session();
  if (!s) return signIn();
  try {
    const body = await readBody(req);
    if (!body) return respond({ error: "Post too long." }, 413);
    if (s.kind === "register" && body.kind !== "register") return join();
    if (
      !(await limitWrites(
        s.kind === "register" ? s.owner : s.profile.me,
        body.kind,
      ))
    )
      return respond(
        { error: "You’re moving quickly. Try again in a minute." },
        429,
      );
    if (s.kind === "register") {
      await register(s.owner, body);
      return respond({ registered: true }, 201);
    }
    if (body.kind === "register") return respond({ registered: true });
    if (body.kind === "visit") {
      await activity(s.profile.me, "visit", Date.now()).run();
      return respond({ recorded: true });
    }
    await change(s.profile, body);
    const updated = await session();
    return updated?.kind === "member"
      ? respond(await readFeed(updated.profile))
      : signIn();
  } catch (e) {
    if (e instanceof Invalid) return respond({ error: e.message }, 400);
    if (e instanceof SyntaxError)
      return respond({ error: "Invalid JSON." }, 400);
    throw e;
  }
}
