// Run against a local worker and disposable D1. Never use test identities on a hosted Site.
/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS test */
const assert = require("node:assert/strict");
const seed = require("node:crypto").randomBytes(5).toString("hex");
/* eslint-enable @typescript-eslint/no-require-imports */

const base = "http://127.0.0.1:8795";
async function request(who, body, status = 200, origin = base, query = "") {
  const res = await fetch(base + "/api/social" + query, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(who
        ? {
            "oai-authenticated-user-id": "qa_appearance_" + who + seed,
            "oai-authenticated-user-email": who + seed + "@sites.test",
          }
        : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(
    res.status,
    status,
    JSON.stringify([who, body, res.status, data.error]),
  );
  assert.match(res.headers.get("cache-control"), /no-store/);
  return data;
}

const defaults = {
  paper: "ivory",
  ink: "poppy",
  type: "editorial",
  size: "normal",
  spacing: "comfy",
  pictures: "full",
  pattern: "plain",
};
const custom = {
  paper: "night",
  ink: "ochre",
  type: "mono",
  size: "large",
  spacing: "compact",
  pictures: "hidden",
  pattern: "grid",
};
const change = (appearance) => ({ kind: "appearance", appearance });

async function run() {
  await request("", null, 401);
  await request("", change(custom), 401);
  await request("a", null, 403);
  await request("a", change(custom), 403);
  for (const who of ["a", "b"]) {
    await request(
      who,
      {
        kind: "register",
        name: "Reader " + who,
        avatar: "🐙",
        handle: who + seed,
      },
      201,
    );
  }
  const a = await request("a");
  const b = await request("b");
  assert(a.me && b.me && a.me !== b.me);
  assert.deepEqual(a.appearance, defaults);
  assert.deepEqual(b.appearance, defaults);
  await request("a", change(custom), 403, "https://example.com");
  await request("a", { ...change(custom), kind: " appearance " }, 400);
  await request("a", { kind: "interests", interests: ["Space"] });
  const saved = await request("a", { ...change(custom), user: b.me });
  assert.deepEqual(saved.appearance, custom);
  assert.deepEqual(saved.interests, ["Space"]);
  assert.deepEqual((await request("a")).appearance, custom);
  const other = await request("b", null, 200, base, "?user=" + a.me);
  assert.deepEqual(other.appearance, defaults);
  assert(other.people.some((p) => p.id === a.me));
  assert(other.people.every((p) => !("appearance" in p)));

  const second = { ...defaults, paper: "sky", ink: "blue", pattern: "dots" };
  await request("b", change(second));
  // Split malformed requests between accounts to stay within the settings limit.
  for (const invalid of [
    null,
    [],
    "night",
    { ...custom, ink: undefined },
    { ...custom, css: "color:red" },
    { ...custom, size: ["large"] },
  ]) {
    await request("a", change(invalid), 400);
  }
  for (const key of Object.keys(defaults)) {
    await request("b", change({ ...defaults, [key]: "url(example)" }), 400);
  }
  assert.deepEqual((await request("a")).appearance, custom);
  await request("a", change(defaults));
  assert.deepEqual((await request("a")).appearance, defaults);
  assert.deepEqual((await request("b")).appearance, second);
  console.log(
    "Appearance access, validation, account privacy, persistence and reset passed.",
  );
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
