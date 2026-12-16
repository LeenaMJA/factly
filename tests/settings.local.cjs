// Run with node tests/settings.local.cjs against a local worker and disposable D1.
/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS test */
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const library = require("../app/trivia/library.json");
/* eslint-enable @typescript-eslint/no-require-imports */

const base = "http://127.0.0.1:8795";
const seed = randomBytes(6).toString("hex");
const topics = [
  "Mixed",
  "Space",
  "Animals",
  "Science",
  "History",
  "Earth",
  "Food",
  "Culture",
  "Books",
];
const levels = ["Mixed", "Easy", "Medium", "Hard"];
const bank = new Map(library.map((q) => [q.prompt, q]));

async function request(who, body, status = 200, path = "/api/trivia") {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      origin: base,
      "Content-Type": "application/json",
      "oai-authenticated-user-id": "qa_settings_" + who + seed,
      "oai-authenticated-user-email": who + seed + "@sites.test",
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

const get = (who, id, status) =>
  request(who, null, status, "/api/trivia?id=" + encodeURIComponent(id));
const move = (who, kind, { id, round, stage }, extra) =>
  request(who, { kind, id, round, stage, ...extra });

function settings(data, expected) {
  assert.equal(data.topic, expected.topic);
  assert.equal(data.difficulty, expected.difficulty);
}

// Check field names only. Prompts and choices can contain words like "order".
function privateFieldsAbsent(data) {
  if (!data || typeof data !== "object") return;
  for (const [key, value] of Object.entries(data)) {
    assert.doesNotMatch(
      key,
      /^(correct|correctIndex|answer|answers|deck|order|explanation|source|url)$/i,
    );
    privateFieldsAbsent(value);
  }
}

function checkQuestion(room, expected, stage) {
  settings(room, expected);
  assert.equal(room.stage, stage);
  assert.equal(room.canAdvance, false);
  privateFieldsAbsent(room);
  const q = room.question;
  assert.equal(q.reveal, null);
  assert.equal(q.mine, null);
  const original = bank.get(q.prompt);
  assert.ok(original, "Unknown prompt " + q.prompt);
  settings(q, original);
  assert.ok(topics.slice(1).includes(q.topic));
  assert.ok(levels.slice(1).includes(q.difficulty));
  if (expected.topic !== "Mixed") assert.equal(q.topic, expected.topic);
  if (expected.difficulty !== "Mixed")
    assert.equal(q.difficulty, expected.difficulty);
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options).size, 4);
  assert.deepEqual([...q.options].sort(), [...original.options].sort());
  return original;
}

async function discover(viewer, id, expected, visible, stage) {
  const card = (await request(viewer)).open.find((c) => c.id === id);
  assert.equal(Boolean(card), visible);
  if (!visible) return;
  settings(card, expected);
  assert.equal(card.stage, stage);
  assert.equal(card.listed, true);
  assert.ok(!("code" in card) && !("question" in card));
  privateFieldsAbsent(card);
}

async function play(host, guest, viewer, expected) {
  const listed = expected.difficulty !== "Mixed" || expected.topic === "Mixed";
  const { id } = await request(host, {
    kind: "create",
    name: "Settings QA",
    listed,
    ...expected,
  });
  const lobby = await get(host, id);
  settings(lobby, expected);
  assert.equal(lobby.stage, 0);
  assert.equal(lobby.question, null);
  const mine = (await request(host)).mine.find((card) => card.id === id);
  settings(mine, expected);
  assert.equal(mine.listed, listed);
  await discover(viewer, id, expected, listed, 0);
  if (guest) {
    if (!listed) await request(guest, { kind: "join", id }, 400);
    await request(
      guest,
      listed ? { kind: "join", id } : { kind: "join", code: lobby.code },
    );
  }
  let room = await move(host, "start", lobby);
  await get(viewer, id, 400);
  await discover(viewer, id, expected, false);
  const prompts = new Set(),
    subjects = new Set(),
    difficulties = new Set();
  for (let stage = 1; stage <= 5; stage++) {
    const original = checkQuestion(room, expected, stage);
    const q = room.question;
    prompts.add(q.prompt);
    subjects.add(q.topic);
    difficulties.add(q.difficulty);
    const choice = q.options.indexOf(original.options[0]);
    const locked = await move(host, "answer", room, { choice });
    assert.equal(locked.question.mine, choice);
    if (guest) {
      privateFieldsAbsent(locked);
      assert.equal(locked.question.reveal, null);
      assert.equal(locked.canAdvance, false);
      const waiting = await get(guest, id);
      checkQuestion(waiting, expected, stage);
      assert.deepEqual(waiting.question, q);
      // Even a correct host answer must not change the public score before reveal.
      assert.equal(
        waiting.players.find((p) => p.id === waiting.host).score,
        stage - 1,
      );
      await move(guest, "answer", waiting, { choice: (choice + 1) % 4 });
    }
    const revealed = guest ? await get(host, id) : locked;
    assert.equal(revealed.canAdvance, true);
    assert.deepEqual(revealed.question.reveal, {
      correct: choice,
      explanation: original.explanation,
      source: original.source,
      url: original.url,
    });
    assert.match(original.url, /^https:\/\//);
    room = await move(host, "next", revealed);
  }
  assert.equal(prompts.size, 5);
  assert.equal(subjects.size, expected.topic === "Mixed" ? 5 : 1);
  assert.equal(difficulties.size, expected.difficulty === "Mixed" ? 3 : 1);
  settings(room, expected);
  assert.equal(room.stage, 6);
  assert.equal(room.question, null);
  assert.equal(room.players[0].score, 5);
  await discover(viewer, id, expected, listed, 6);
  if (guest) await request(guest, { kind: "leave", id });
  let again = await move(host, "start", room);
  assert.notEqual(again.round, room.round);
  assert.ok(again.players.every((p) => p.score === 0));
  for (let stage = 1; stage <= 5; stage++) {
    const original = checkQuestion(again, expected, stage);
    assert(!prompts.has(original.prompt), "A rematch repeated a question");
    prompts.add(original.prompt);
    const choice = again.question.options.indexOf(original.options[0]);
    const revealed = await move(host, "answer", again, { choice });
    assert.equal(revealed.question.reveal.correct, choice);
    again = await move(host, "next", revealed);
  }
  assert.equal(prompts.size, 10);
  assert.equal(again.stage, 6);
  assert.equal(again.players[0].score, 5);
  await request(host, { kind: "leave", id });
}

async function run() {
  assert.equal(bank.size, library.length, "Duplicate prompts in the library");
  assert.equal(
    new Set(library.map((q) => q.id)).size,
    library.length,
    "Duplicate IDs",
  );
  const hosts = Array.from({ length: topics.length * 2 }, (_, i) => "p" + i);
  for (const who of [...hosts, "bad"]) {
    await request(
      who,
      {
        kind: "register",
        name: "Settings " + who,
        avatar: "🐙",
        handle: who + seed,
      },
      201,
      "/api/social",
    );
  }
  for (const invalid of [
    { topic: "Unknown" },
    { difficulty: "Extreme" },
    { topic: ["Space"] },
    { difficulty: null },
  ]) {
    const result = await request(
      "bad",
      {
        kind: "create",
        name: "Invalid settings",
        topic: "Mixed",
        difficulty: "Mixed",
        ...invalid,
      },
      400,
    );
    assert.match(result.error, /topic and difficulty/i);
  }
  assert.deepEqual((await request("bad")).mine, []);
  // Two groups per host, each with two full games, stay under the minute limit.
  for (const [i, topic] of topics.entries()) {
    for (const [j, difficulty] of levels.entries()) {
      const index = i * 2 + Math.floor(j / 2);
      const guest =
        difficulty === "Mixed" ? hosts[(index + 1) % hosts.length] : null;
      const viewer = hosts[(index + 2) % hosts.length];
      try {
        await play(hosts[index], guest, viewer, { topic, difficulty });
      } catch (error) {
        throw new Error(`Failed for ${topic} / ${difficulty}`, {
          cause: error,
        });
      }
    }
    console.log(topic, "passed at all four levels");
  }
  console.log(
    "36 combinations, 360 questions, full rematches, discovery, privacy and invalid settings passed",
  );
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
