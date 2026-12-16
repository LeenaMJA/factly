// Run with a disposable local D1 and FACTLY_EDITOR=qa-owner@sites.test.
/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS test */
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
/* eslint-enable @typescript-eslint/no-require-imports */
const base = "http://127.0.0.1:8795";
const endpoint = "/api/discussions";
const seed = randomBytes(5).toString("hex");

function checkPublicFields(value) {
  if (!value || typeof value !== "object") return;
  for (const [key, item] of Object.entries(value)) {
    assert.doesNotMatch(
      key,
      /^(owner|email|interests|shelf|registered|seen)$/i,
    );
    checkPublicFields(item);
  }
}

async function request(
  who,
  body,
  status = 200,
  path = endpoint,
  origin = base,
) {
  const res = await fetch(base + path, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(who
        ? {
            "oai-authenticated-user-id": "qa_discuss_" + who + seed,
            "oai-authenticated-user-email":
              who === "editor"
                ? "qa-owner@sites.test"
                : who + seed + "@sites.test",
          }
        : {}),
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(
    res.status,
    status,
    JSON.stringify([path, body?.kind, status, res.status]),
  );
  assert.match(res.headers.get("cache-control"), /no-store/);
  const data = await res.json();
  if (path.startsWith(endpoint)) checkPublicFields(data);
  return data;
}

const room = (who, id, status) =>
  request(who, null, status, endpoint + "?room=" + encodeURIComponent(id));
const directory = (who, filters) =>
  request(who, null, 200, endpoint + "?" + new URLSearchParams(filters));
const feed = (who) => request(who, null, 200, "/api/social");

async function run() {
  const title = "The Violet Moon " + seed;
  const start = {
    kind: "post",
    medium: "book",
    title,
    text: "Who would you want as the narrator?",
    spoiler: false,
  };
  for (const [who, status] of [
    ["", 401],
    ["guest", 403],
  ]) {
    await request(who, null, status);
    await room(who, "book-11", status);
    await request(who, start, status);
  }
  for (const who of ["a", "b", "editor"]) {
    await request(
      who,
      {
        kind: "register",
        name: "Reader " + who,
        avatar: "🐙",
        handle: who + seed,
      },
      201,
      "/api/social",
    );
  }
  const a = await feed("a");
  assert.ok(a.me && !a.editor);
  assert.equal((await feed("editor")).editor, true);
  await request("a", start, 403, endpoint, "https://example.com");
  for (const [id, medium] of [
    ["book-11", "book"],
    ["movie-inception", "movie"],
  ]) {
    const preset = await room("a", id);
    assert.equal(preset.room.id, id);
    assert.equal(preset.room.medium, medium);
  }
  await room("a", randomUUID(), 400);
  await request("a", { ...start, medium: "podcast" }, 400);
  await request("a", { ...start, title: "   " }, 400);
  await request("a", { ...start, text: "   " }, 400);

  const book = await request("a", start);
  assert.ok(book.id && book.room);
  const movie = await request("b", { ...start, medium: "movie" });
  assert.notEqual(movie.room, book.room);
  const first = await room("b", book.room);
  assert.equal(first.room.title, title);
  assert.equal(first.room.count, 1);
  assert.equal(first.more, false);
  const message = first.messages[0];
  assert.equal(message.id, book.id);
  assert.equal(message.text, start.text);
  assert.equal(message.replyTo, null);
  assert.equal(message.spoiler, false);
  assert.equal(message.author.id, a.me);
  assert.equal(message.author.handle, "a" + seed);
  assert.equal(message.author.name, "Reader a");
  assert.equal(message.author.avatar, "🐙");

  const secret = "The last page changes everything " + seed;
  const sameBook = await request("b", {
    ...start,
    title: "  " + title.toUpperCase().replaceAll(" ", "   ") + "  ",
    text: secret,
    spoiler: true,
  });
  assert.equal(sameBook.room, book.room);
  assert.notEqual(sameBook.id, book.id);
  const filtered = await directory("a", { q: seed, medium: "book" });
  assert.equal(filtered.more, false);
  assert.equal(filtered.rooms.length, 1);
  assert.equal(filtered.rooms[0].id, book.room);
  assert.equal(filtered.rooms[0].count, 2);
  assert.equal(filtered.rooms[0].preview, null);
  assert(!JSON.stringify(filtered).includes(secret));
  const movies = await directory("a", { q: seed, medium: "movie" });
  assert.deepEqual(
    movies.rooms.map((r) => r.id),
    [movie.room],
  );

  const reply = {
    kind: "post",
    room: book.room,
    replyTo: sameBook.id,
    text: "I had the same reaction " + seed,
    spoiler: false,
  };
  await request("b", { ...reply, room: movie.room }, 400);
  await request("b", { ...reply, replyTo: randomUUID() }, 400);
  const response = await request("a", reply);
  const messages = (await room("b", book.room)).messages;
  assert.deepEqual(
    messages.map((m) => m.id),
    [response.id, sameBook.id, book.id],
  );
  assert.equal(messages[0].replyTo, sameBook.id);
  assert.equal(messages[0].spoiler, true);
  assert.equal(messages[1].spoiler, true);
  assert.equal(messages[1].text, secret);
  const latest = await directory("b", { q: seed, medium: "book" });
  assert.equal(latest.rooms[0].preview, null);
  assert(!JSON.stringify(latest).includes(reply.text));
  const alerts = (await feed("b")).discussionAlerts;
  assert(
    alerts.some(
      (alert) => alert.room === book.room && alert.time && alert.label,
    ),
  );
  assert(!JSON.stringify(alerts).includes(reply.text));
  assert(!JSON.stringify(alerts).includes(secret));

  const like = { kind: "like", id: book.id, liked: true };
  await request("b", { ...like, id: randomUUID() }, 400);
  const original = async (who) =>
    (await room(who, book.room)).messages.find((m) => m.id === book.id);
  for (const liked of [true, false]) {
    await request("b", { ...like, liked });
    await request("b", { ...like, liked });
    const viewer = await original("b");
    const author = await original("a");
    assert.equal(viewer.likes, Number(liked));
    assert.equal(author.likes, Number(liked));
    assert.equal(viewer.liked, liked);
    assert.equal(author.liked, false);
  }

  const mine = await directory("a", { q: seed, mine: "1" });
  assert.deepEqual(
    mine.rooms.map((r) => r.id),
    [book.room],
  );
  const pin = await request(
    "a",
    null,
    200,
    endpoint + "?room=" + book.room + "&focus=" + response.id,
  );
  assert.equal(pin.focus.id, response.id);
  const report = { kind: "report", id: book.id };
  await request("b", report);
  await request("b", { ...report, kind: "dismiss" }, 400);
  assert(!(await original("a")).reported);
  assert((await original("editor")).reported);
  assert(
    (await feed("editor")).discussionAlerts.some(
      (alert) => alert.message === book.id,
    ),
  );
  assert(
    !(await feed("a")).discussionAlerts.some(
      (alert) => alert.message === book.id,
    ),
  );
  await request("editor", { ...report, kind: "dismiss" });
  assert(!(await original("editor")).reported);
  const remove = { kind: "remove", id: book.id };
  await request("b", remove, 400);
  assert.equal((await original("b")).text, start.text);
  await request("a", remove);
  assert.equal(await original("b"), undefined);
  await request("editor", { ...remove, id: response.id });
  const remaining = await room("a", book.room);
  assert.equal(remaining.room.count, 1);
  assert.deepEqual(
    remaining.messages.map((m) => m.id),
    [sameBook.id],
  );
  await request("b", { kind: "remove", id: sameBook.id });
  await room("a", book.room, 400);
  assert.equal(
    (await directory("a", { q: seed, medium: "book" })).rooms.length,
    0,
  );
  const added = await request("a", {
    kind: "post",
    room: movie.room,
    text: "Does the film tell the story differently?",
    replyTo: movie.id,
  });
  await request("b", { kind: "remove", id: movie.id });
  const orphan = await room("a", movie.room);
  assert.equal(orphan.messages[0].id, added.id);
  assert.equal(orphan.messages[0].replyTo, null);
  await request("a", { kind: "remove", id: added.id });
  await room("b", movie.room, 400);
  console.log(
    "Discussion access, title matching, filters, spoilers, replies, alerts, likes and moderation passed.",
  );
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
