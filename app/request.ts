import { Invalid } from "./server";
export async function readBody(req: Request) {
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

export function validWrite(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    (site && site !== "same-origin") ||
    (origin !== null && origin !== new URL(req.url).origin) ||
    (!origin && site !== "same-origin")
  )
    return false;
  return true;
}
