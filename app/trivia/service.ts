import { env } from "cloudflare:workers";
import { starter } from "../starter";
import legacy from "./questions.json";
import bank from "./library.json";
import {
  triviaTopics,
  difficulties,
  type Settings,
  groupLimit,
  rounds,
  seconds,
  type Room,
  type Directory,
  type Card,
} from "./types";
import { activity } from "../activity";
import { Invalid } from "../server";

const duration = seconds * 1000;
const db = () => env.DB!;
type Body = Record<string, unknown>;
type Row = {
  id: string;
  name: string;
  code: string;
  listed: number;
  players: string;
  state: string;
  updated: number;
  version: number;
};
type Pick = { id: string; order: number[] };
type Game = Settings & {
  round: string;
  stage: number;
  deck: Pick[];
  opened: number;
  answers: Record<string, number[]>;
};
type Person = { id: string; name: string; handle: string; avatar: string };
const blank = ({ topic, difficulty }: Settings): Game => ({
  topic,
  difficulty,
  round: crypto.randomUUID(),
  stage: 0,
  deck: [],
  opened: 0,
  answers: {},
});
const roster = (r: Row): string[] => JSON.parse(r.players);
// Groups created before topic selection keep their current round.
const game = (r: Row): Game => ({
  topic: "Mixed",
  difficulty: "Mixed",
  ...JSON.parse(r.state),
});
function setting<T extends string>(value: unknown, choices: readonly T[]): T {
  if (value === undefined) return choices[0];
  const choice = choices.find((option) => option === value);
  ensure(choice, "Choose a valid topic and difficulty.");
  return choice;
}
const isPlaying = (g: Game) => g.stage > 0 && g.stage <= rounds;
function ensure(ok: unknown, msg = "This group isn’t available."): asserts ok {
  if (!ok) throw new Invalid(msg);
}
function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => alphabet[n % 32],
  ).join("");
}
function shuffle<T>(values: T[]) {
  const list = [...values];
  for (let i = list.length - 1; i > 0; i--) {
    const index = Math.floor(Math.random() * (i + 1));
    [list[index], list[i]] = [list[i], list[index]];
  }
  return list;
}
function deck({ topic, difficulty, deck: previous }: Game) {
  // Every topic has a full set at every level. Mixed games rotate through
  // all three levels and use five different topics when possible.
  const subjects = shuffle(triviaTopics.filter((t) => t !== "Mixed"));
  const levels = shuffle(difficulties.filter((d) => d !== "Mixed"));
  const used = new Set(previous.map((p) => p.id));
  const selected = new Set<string>();
  return Array.from({ length: rounds }, (_, i) => {
    const subject = topic === "Mixed" ? subjects[i % subjects.length] : topic;
    const level =
      difficulty === "Mixed" ? levels[i % levels.length] : difficulty;
    const pool = shuffle(
      bank.filter(
        (q) =>
          q.topic === subject && q.difficulty === level && !selected.has(q.id),
      ),
    );
    const pick = pool.find((q) => !used.has(q.id)) ?? pool[0];
    ensure(pick, "There aren’t enough reviewed questions for a round yet.");
    selected.add(pick.id);
    return { id: pick.id, order: shuffle([0, 1, 2, 3]) };
  });
}
function lookup(id: string) {
  const current = bank.find((q) => q.id === id);
  if (current) return current;
  const question = legacy.find((q) => q.id === id);
  const fact = starter.find((f) => f.id === id);
  ensure(question && fact, "This question is unavailable.");
  return {
    ...question,
    topic: fact.topic,
    difficulty: undefined,
    explanation: fact.text,
    source: fact.source,
    url: fact.url,
  };
}
const memberSQL =
  "EXISTS (SELECT 1 FROM json_each(g.players) AS p WHERE p.value=?1)";
export async function directory(me: string): Promise<Directory> {
  const result = await db()
    .prepare(
      `SELECT g.id,g.name,g.listed,
 COALESCE(json_extract(g.state,'$.topic'),'Mixed') AS topic,
 COALESCE(json_extract(g.state,'$.difficulty'),'Mixed') AS difficulty,
 json_array_length(g.players) AS size,json_extract(g.state,'$.stage') AS stage,json_extract(g.players,'$[0]')=?1 AS host,${memberSQL} AS mine
 FROM trivia_groups g WHERE ${memberSQL} OR (g.listed=1 AND g.updated>?2 AND json_array_length(g.players)<?3 AND json_extract(g.state,'$.stage') IN (0,?4))
 ORDER BY mine DESC,g.updated DESC LIMIT 50`,
    )
    .bind(me, Date.now() - 86400000, groupLimit, rounds + 1)
    .all<Card & { mine: number }>();
  const data: Directory = { mine: [], open: [] };
  for (const { mine, ...card } of result.results)
    data[mine ? "mine" : "open"].push({
      ...card,
      host: !!card.host,
      listed: !!card.listed,
    });
  return data;
}
async function find(value: unknown, code = false) {
  ensure(
    typeof value === "string" && value.length <= 64,
    "Check the invite code and try again.",
  );
  const r = await db()
    .prepare(
      code
        ? "SELECT * FROM trivia_groups WHERE code=?"
        : "SELECT * FROM trivia_groups WHERE id=?",
    )
    .bind(code ? value.trim().toUpperCase().replace(/[\s-]/g, "") : value)
    .first<Row>();
  ensure(
    r,
    code
      ? "That code doesn’t match an active group."
      : "This group no longer exists.",
  );
  return r;
}
function finished(g: Game, ids: string[], now: number) {
  return (
    isPlaying(g) &&
    (now >= g.opened + duration ||
      ids.every((id) => g.answers[id]?.[g.stage - 1] != null))
  );
}
function score(g: Game, id: string, reveal: boolean) {
  const limit = isPlaying(g) && !reveal ? g.stage - 1 : g.stage;
  return g.deck
    .slice(0, limit)
    .reduce(
      (n, item, i) => n + Number(item.order[g.answers[id]?.[i]] === 0),
      0,
    );
}
function rights(
  g: Game,
  ids: string[],
  me: string,
  now: number,
  updated: number,
) {
  const host = ids[0] === me;
  return {
    canAdvance:
      finished(g, ids, now) && (host || now >= g.opened + duration + 5000),
    canStart: !isPlaying(g) && (host || now - updated >= 60000),
  };
}
export async function room(me: string, id: unknown): Promise<Room> {
  const row = await find(id),
    ids = roster(row);
  ensure(ids.includes(me), "Join this group with an invite code first.");
  const g = game(row),
    now = Date.now(),
    idx = g.stage - 1;
  const people = await db()
    .prepare(
      "SELECT id,name,avatar,handle FROM members WHERE registered=1 AND id IN (" +
        ids.map(() => "?").join(",") +
        ")",
    )
    .bind(...ids)
    .all<Person>();
  const reveal = finished(g, ids, now);
  const players = ids
    .map((id) => ({
      ...people.results.find((p) => p.id === id)!,
      id,
      score: score(g, id, reveal),
      answered: isPlaying(g) && g.answers[id]?.[idx] != null,
    }))
    .sort((a, b) => b.score - a.score);
  let question: Room["question"] = null;
  if (isPlaying(g)) {
    const item = g.deck[idx],
      q = lookup(item.id);
    question = {
      prompt: q.prompt,
      options: item.order.map((i) => q.options[i]),
      topic: q.topic,
      difficulty: q.difficulty,
      mine: g.answers[me]?.[idx] ?? null,
      end: g.opened + duration,
      reveal: reveal
        ? {
            correct: item.order.indexOf(0),
            explanation: q.explanation,
            source: q.source,
            url: q.url,
          }
        : null,
    };
  }
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    listed: !!row.listed,
    topic: g.topic,
    difficulty: g.difficulty,
    stage: g.stage,
    round: g.round,
    host: ids[0],
    players,
    question,
    serverTime: now,
    ...rights(g, ids, me, now, row.updated),
  };
}
async function capacity(me: string) {
  const membership = await db()
    .prepare(`SELECT count(*) n FROM trivia_groups g WHERE ${memberSQL}`)
    .bind(me)
    .first<{ n: number }>();
  ensure(
    membership && membership.n < 12,
    "You’re in 12 groups. Leave one before joining another.",
  );
}
export async function act(me: string, b: Body) {
  const kind = b.kind;
  if (kind === "create") {
    const name =
      typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
    ensure(
      name.length >= 2 &&
        name.length <= 36 &&
        !/[\u0000-\u001F\u202A-\u202E\u2066-\u2069]/.test(name),
      "Choose a group name with 2 to 36 characters.",
    );
    const settings = {
      topic: setting(b.topic, triviaTopics),
      difficulty: setting(b.difficulty, difficulties),
    };
    await capacity(me);
    const id = crypto.randomUUID();
    await db()
      .prepare(
        "INSERT INTO trivia_groups (id,code,name,listed,players,state,updated) VALUES(?,?,?,?,?,?,?)",
      )
      .bind(
        id,
        makeCode(),
        name,
        b.listed === true ? 1 : 0,
        JSON.stringify([me]),
        JSON.stringify(blank(settings)),
        Date.now(),
      )
      .run();
    return { id };
  }
  const byCode = kind === "join" && typeof b.code === "string";
  // A versioned compare-and-swap makes simultaneous answers safe. Re-evaluate
  // the round, current membership and deadline after every conflict.
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = await find(byCode ? b.code : b.id, byCode);
    const ids = roster(r),
      g = game(r),
      now = Date.now();
    if (kind === "join") {
      if (ids.includes(me)) return { id: r.id };
      ensure(
        byCode || r.listed === 1,
        "You need an invite code for this group.",
      );
      ensure(ids.length < groupLimit, "This group is full.");
      ensure(!isPlaying(g), "A game is underway. Join once the scores are in.");
      await capacity(me);
      ids.push(me);
    } else {
      ensure(ids.includes(me));
      if (kind === "leave") {
        ids.splice(ids.indexOf(me), 1);
        delete g.answers[me];
      } else {
        ensure(
          b.round === g.round && b.stage === g.stage,
          "The game has moved on. Refreshing…",
        );
        const allowed = rights(g, ids, me, now, r.updated);
        if (kind === "start") {
          ensure(allowed.canStart, "Wait for the host to start.");
          const next = deck(g);
          Object.assign(g, blank(g), {
            stage: 1,
            deck: next,
            opened: Date.now(),
          });
        } else if (kind === "answer") {
          ensure(
            isPlaying(g) && !finished(g, ids, now),
            "Time’s up for this question.",
          );
          const choice = b.choice;
          ensure(
            typeof choice === "number" &&
              Number.isInteger(choice) &&
              choice >= 0 &&
              choice < 4,
            "Choose one answer.",
          );
          const picks = (g.answers[me] ??= []);
          ensure(
            picks[g.stage - 1] == null,
            "Your answer is already locked in.",
          );
          picks[g.stage - 1] = choice;
        } else if (kind === "next") {
          ensure(
            allowed.canAdvance,
            "Wait for the answer reveal and the host.",
          );
          g.stage++;
          g.opened = now;
        } else throw new Invalid("Unknown game action.");
      }
    }
    const change = ids.length
      ? db()
          .prepare(
            "UPDATE trivia_groups SET players=?,state=?,updated=?,version=version+1 WHERE id=? AND version=?",
          )
          .bind(JSON.stringify(ids), JSON.stringify(g), now, r.id, r.version)
      : db()
          .prepare("DELETE FROM trivia_groups WHERE id=? AND version=?")
          .bind(r.id, r.version);
    const result = await change.run();
    if (result.meta.changes !== 1) continue;
    if (kind === "answer") await activity(me, "trivia", now).run();
    if (kind === "join") return { id: r.id };
    if (kind === "leave") return { left: true };
    return room(me, r.id);
  }
  throw new Invalid("The group is busy. Please try again.");
}
