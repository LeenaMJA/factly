const assert = require("node:assert/strict");
const base = "http://127.0.0.1:8795",
  seed = Date.now().toString(36);
async function request(
  who,
  body,
  status = 200,
  path = "/api/trivia",
  origin = base,
) {
  const res = await fetch(base + path, {
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(who
        ? {
            "oai-authenticated-user-id": "qa_trivia_" + who + seed,
            "oai-authenticated-user-email": who + seed + "@sites.test",
          }
        : {}),
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(
    res.status,
    status,
    JSON.stringify([status, res.status, body?.kind, data.error]),
  );
  assert.match(res.headers.get("cache-control"), /no-store/);
  return data;
}
async function run() {
  await request("", null, 401);
  await request("unauth", null, 403);
  const [a, b, c] = await Promise.all(
    ["a", "b", "c"].map((w) =>
      request(
        w,
        { kind: "register", name: "Test " + w, avatar: "🐙", handle: w + seed },
        201,
        "/api/social",
      ),
    ),
  );
  const get = (who, id, code = 200) =>
    request(who, null, code, "/api/trivia?id=" + id);
  const create = (listed = false) =>
    request("a", { kind: "create", name: "Round QA", listed });
  const { id } = await create();
  const lobby = await get("a", id);
  await get("b", id, 400);
  await request("b", { kind: "join", id }, 400);
  assert(!(await request("b")).open.some((o) => o.id === id));
  await request("b", { kind: "join", code: lobby.code.toLowerCase() });
  await request(
    "c",
    { kind: "join", code: lobby.code },
    403,
    "/api/trivia",
    "https://example.com",
  );
  const start = { kind: "start", round: lobby.round, id, stage: 0 };
  await request("b", start, 400);
  let live = await request("a", start);
  assert.equal(live.players.length, 2);
  assert.equal(live.question.reveal, null);
  assert(
    !JSON.stringify(live).match(/"(correct|order|deck|explanation|answers)":/),
  );
  assert.equal(live.topic, "Mixed");
  assert.equal(live.difficulty, "Mixed");
  await request("c", { kind: "join", code: lobby.code }, 400);
  console.log(
    "Guest, private membership, host role, answer privacy and origin OK",
  );
  const api = (kind) => ({ kind, id, round: live.round, stage: live.stage });
  for (let i = 0; i < 5; i++) {
    const ans = { ...api("answer"), choice: 0 };
    await request("a", api("next"), 400);
    await Promise.all(["a", "b"].map((w) => request(w, ans)));
    await request("a", ans, 400);
    const reveal = await get("b", id);
    assert(reveal.question.reveal.url.startsWith("https://"));
    assert(reveal.players.every((p) => p.answered));
    assert.equal(reveal.players[0].score, reveal.players[1].score);
    live = await request("a", api("next"));
    await request("a", ans, 400);
  }
  assert.equal(live.stage, 6);
  assert.equal(live.question, null);
  const again = await request("a", api("start"));
  assert.equal(again.stage, 1);
  assert(again.players.every((p) => p.score === 0));
  assert(again.round !== live.round);
  await request("a", { kind: "leave", id });
  const only = await get("b", id);
  assert.equal(only.host, only.players[0].id);
  await request("b", { kind: "leave", id });
  await get("b", id, 400);
  console.log(
    "Concurrent scoring, stale and duplicate answers, ties, new game, host transfer, closing last group OK",
  );
  const open = await create(true);
  assert((await request("c")).open.some((p) => p.id === open.id));
  await request("c", { kind: "join", id: open.id });
  const final = await get("a", open.id);
  const started = await request("a", {
    kind: "start",
    id: open.id,
    stage: final.stage,
    round: final.round,
  });
  console.log("Public discovery OK, checking deadline");
  await new Promise((r) => setTimeout(r, 30500));
  let timed = await get("a", open.id);
  assert(timed.question.reveal && timed.canAdvance);
  assert(timed.players.every((p) => p.score === 0));
  await request(
    "a",
    { kind: "answer", id: open.id, round: started.round, stage: 1, choice: 0 },
    400,
  );
  console.log("Timeout reveal and no late score OK");
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
