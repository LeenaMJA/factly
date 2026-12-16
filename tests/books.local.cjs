// Run against a local worker and disposable D1. Never use test identities on a hosted Site.
/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS test */
const assert = require("node:assert/strict");
const seed = require("node:crypto").randomBytes(5).toString("hex");
/* eslint-enable @typescript-eslint/no-require-imports */
const base = "http://127.0.0.1:8795";
async function request(
  who,
  body,
  status = 200,
  path = "/api/books",
  origin = base,
) {
  const res = await fetch(base + path, {
    redirect: "error",
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(who
        ? {
            "oai-authenticated-user-id": "qa_books_" + who + seed,
            "oai-authenticated-user-email": who + seed + "@sites.test",
          }
        : {}),
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(res.status, status, JSON.stringify([path, status, res.status]));
  assert.match(res.headers.get("cache-control"), /no-store/);
  return res.json();
}
async function run() {
  const change = { kind: "shelf", book: "11", status: "Want to read" };
  await request("", undefined, 401);
  await request("", change, 401);
  await request("a", undefined, 403);
  await request("a", change, 403);
  await Promise.all(
    ["a", "b"].map((w) =>
      request(
        w,
        {
          kind: "register",
          name: "Reader " + w,
          avatar: "🐙",
          handle: w + seed,
        },
        201,
        "/api/social",
      ),
    ),
  );
  const [a, b] = await Promise.all(
    ["a", "b"].map((w) => request(w, null, 200, "/api/social")),
  );
  assert(a.me && b.me && a.me !== b.me);
  await request("a", change, 403, "/api/books", "https://example.com");
  await request("a", { ...change, book: "12345678" }, 400);
  await request("a", { ...change, status: "unknown" }, 400);
  await request("a", { kind: "shelf", book: "11" }, 400);
  assert.deepEqual(await request("a"), { shelf: {} });
  for (const status of ["Want to read", "Reading", "Finished"]) {
    const expected = { shelf: { 11: status } };
    assert.deepEqual(
      await request("a", { ...change, status, user: b.me }),
      expected,
    );
    assert.deepEqual(await request("a"), expected);
    assert.deepEqual(await request("b", null, 200, "/api/books?user=" + a.me), {
      shelf: {},
    });
  }
  assert.deepEqual(await request("b", change), {
    shelf: { 11: change.status },
  });
  assert.deepEqual(await request("a", { ...change, status: null }), {
    shelf: {},
  });
  assert.deepEqual(await request("b"), { shelf: { 11: change.status } });
  assert.equal(
    "shelf" in (await request("b", null, 200, "/api/social")),
    false,
  );
  console.log(
    "Shelf validation, sign-in, per-account reads and writes, all three reading statuses and removal passed.",
  );
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
