// Every case goes the whole way: a request signed as Wolu signs it, through the handler,
// reading from a stand-in for Wolu's storage routes. The writes that come back are applied
// here as Wolu would. Holding and allowing a big change is Wolu's side, and tested there.
import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import row from "./registry-row.json";

const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const publicKey = { ...(await crypto.subtle.exportKey("jwk", keys.publicKey)), kid: "local" };

/** `collection/id` → the record. */
const store = new Map<string, Record<string, any>>();
let reads = 0;

const wolu = Bun.serve({
  port: 0,
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/.well-known/jwks.json") return Response.json({ keys: [publicKey] });
    if (request.headers.get("authorization") !== "Bearer read-token") return new Response("who", { status: 401 });
    const body = (await request.json()) as any;
    reads++;
    if (body.ns !== "peak") return new Response("not yours", { status: 403 });
    if (pathname === "/api/v1/storage/get") {
      const found = store.get(`${body.collection}/${body.id}`);
      return Response.json({ record: found ? { id: body.id, metadata: found } : null });
    }
    if (pathname !== "/api/v1/storage/query-v2") return new Response("not found", { status: 404 });
    const { where, orderBy, limit = 100 } = body.query;
    const matches = [...store]
      .filter(([key, m]) => key.startsWith(`${body.collection}/`) && where.every((w: any) =>
        w.op === "exists" ? (w.field in m) === w.value : w.op === "gte" ? m[w.field] >= w.value : m[w.field] <= w.value))
      .sort(([, a], [, b]) => String(a[orderBy.field]).localeCompare(String(b[orderBy.field])) * (orderBy.dir === "desc" ? -1 : 1));
    return Response.json({
      records: matches.slice(0, limit).map(([key, metadata]) => ({ id: key.split("/")[1], metadata })),
      ...(matches.length > limit ? { nextCursor: "more" } : {}),
    });
  },
});
process.env.WOLU_API_URL = wolu.url.origin;
const { default: server } = await import("./index");
const { registryRow } = await import("./register");
afterAll(() => wolu.stop(true));

const b64url = (data: ArrayBuffer | Uint8Array) => Buffer.from(data as Uint8Array).toString("base64url");
const bytes = (s: string) => new TextEncoder().encode(s);

async function signed(action: string, args: unknown) {
  const id = crypto.randomUUID();
  const body = JSON.stringify({ id, app: "peak", action, args, user: { id: "p1" }, api: { baseUrl: wolu.url.origin, token: "read-token" }, sentAt: Date.now() });
  const sha256 = Buffer.from(await crypto.subtle.digest("SHA-256", bytes(body))).toString("hex");
  const input = [
    { alg: "ES256", typ: "wolu-action+jwt", kid: "local" },
    { iss: "wolu", aud: "app:peak", jti: id, exp: Math.floor(Date.now() / 1000) + 60, sha256 },
  ].map((part) => b64url(bytes(JSON.stringify(part)))).join(".");
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, bytes(input));
  return new Request("https://peak.example.com/", { method: "POST", headers: { "wolu-signature": `${input}.${b64url(signature)}` }, body });
}

/** The answer, with its writes made. */
async function run(action: string, args: unknown = {}) {
  const res = await server.fetch(await signed(action, args));
  const answer = (await res.json()) as any;
  for (const w of answer.writes ?? []) {
    const key = `${w.collection}/${w.id}`;
    store.set(key, w.replace ?? { ...store.get(key), ...w.patch });
  }
  return { status: res.status, ...answer };
}

const dinner = { name: "Pasta", meal: "dinner", kcal: 620, protein: 22, carbs: 90, fat: 15 };
const foods = () => [...store.keys()].filter((key) => key.startsWith("food/"));
const on = "2026-12-27";
const titles = () => store.get("plan/week")!.days.map((d: any[]) => d.map((i) => i.title));

beforeEach(() => {
  store.clear();
  store.set("state/sync", { syncedAt: "2026-12-27T08:00:00Z" });
  reads = 0;
});

test("registry-row.json is what the declarations say (bun server/register.ts)", () => {
  expect(row.actions as object).toEqual(JSON.parse(JSON.stringify(registryRow(null).actions)));
});

const ANY_ARGS: Record<string, unknown> = {
  overview: {},
  workouts: { from: on },
  food: { from: on },
  measurements: { from: on },
  logFood: { day: on, items: [dinner] },
  updateFood: { id: "f1", kcal: 1 },
  logMeasurement: { day: on, values: { weight: 80 } },
  setPlanDay: { day: "Monday", items: [] },
  setWeek: { days: [{ day: "Monday", items: [] }] },
  deleteFood: { ids: ["f1"] },
  deleteMeasurements: { ids: ["m1"] },
};

test("every action has a case here", () => expect(Object.keys(ANY_ARGS)).toEqual(Object.keys(row.actions)));

test.each(Object.entries(ANY_ARGS))("%s refuses before Peak has synced", async (action, args) => {
  store.clear();
  const answer = await run(action, args);
  expect(answer).toEqual({
    status: 200,
    result: { refused: "Peak isn't connected to this account. The person can turn that on in Peak's settings.", code: "app_not_connected" },
  });
  expect(store.size).toBe(0);
});

test("a forged or repeated request is turned away", async () => {
  expect((await server.fetch(new Request("https://peak.example.com/", { method: "POST", body: "{}" }))).status).toBe(401);
  const request = await signed("overview", {});
  expect((await server.fetch(request.clone())).status).toBe(200);
  expect((await server.fetch(request)).status).toBe(409);
});

describe("reading", () => {
  test("overview", async () => {
    store.set("profile/me", { unitSystem: "metric", foodPlan: { track: "full" } });
    store.set("plan/week", { days: [[{ id: "a", type: "Gym", title: "Push" }]] });
    store.set("goals/g1", { name: "Bench 100", createdAt: "2026-01-01" });
    store.set("measurements/m1", { at: "2026-12-01T12:00:00.000Z", values: { weight: 82 } });
    store.set("measurements/m2", { at: "2026-12-20T12:00:00.000Z", values: { weight: 80 } });
    const { result } = await run("overview");
    expect(result).toMatchObject({
      syncedAt: "2026-12-27T08:00:00Z",
      showsUnits: "metric",
      foodPlan: { track: "full" },
      goals: [{ name: "Bench 100", target: null, state: "active" }],
      latestMeasurement: { id: "m2", values: { weight: 80 } },
    });
    expect(result.plan[0]).toEqual({ day: "Monday", items: [{ type: "Gym", title: "Push" }] });
    expect(result.moreGoals).toBeUndefined();
    expect(reads).toBe(5);
  });

  test("overview says when there are more goals", async () => {
    for (let i = 0; i < 51; i++) store.set(`goals/g${i}`, { name: `g${i}`, createdAt: "2026-01-01" });
    const { result } = await run("overview");
    expect(result.goals).toHaveLength(50);
    expect(result.moreGoals).toBe(true);
  });

  test("workouts, with sets as words", async () => {
    store.set("sessions/s1", {
      localDay: on, type: "Gym", title: "Push", durationMin: 40,
      entries: [{ exerciseId: "bench", sets: [{ weight: { value: 80, unit: "kg" }, reps: 5 }] }],
    });
    store.set("sessions/old", { localDay: "2026-01-01", type: "Gym", title: "Old" });
    const { result } = await run("workouts", { from: "2026-12-01", to: on });
    expect(result.workouts).toEqual([{ id: "s1", day: on, type: "Gym", title: "Push", minutes: 40, exercises: [{ exercise: "bench", sets: ["80 kg × 5 reps"] }] }]);
  });

  test("measurements, the last day whole", async () => {
    store.set("measurements/m1", { at: `${on}T23:00:00.000Z`, values: { waist: 80 } });
    const { result } = await run("measurements", { from: on });
    expect(result).toEqual({ measurements: [{ id: "m1", at: `${on}T23:00:00.000Z`, values: { waist: 80 } }] });
  });

  test("food cut by the limit drops the total of its oldest day", async () => {
    for (let i = 0; i < 301; i++) store.set(`food/f${i}`, { day: i < 2 ? "2026-12-26" : on, ...dinner });
    const { result } = await run("food", { from: "2026-12-26", to: on });
    expect(result.more).toBe(true);
    expect(result.entries).toHaveLength(300);
    expect(Object.keys(result.totals)).toEqual([on]);
  });

  test.each([
    ["a day that does not exist", { from: "2026-02-30" }, "2026-02-30 is not a day"],
    ["a day in another format", { from: "2026-2-3" }, "2026-2-3 is not a day"],
    ["a range backwards", { from: on, to: "2026-12-01" }, "`to` is before `from`"],
  ])("%s is refused", async (_, args, refused) => {
    expect((await run("food", args)).result).toEqual({ refused, code: "invalid_args" });
  });
});

describe("writing", () => {
  test("logged food is written, and read back", async () => {
    const answer = await run("logFood", { day: on, items: [dinner] });
    expect(answer.result.logged[0]).toMatchObject({ name: "Pasta", kcal: 620 });
    const { result } = await run("food", { from: on });
    expect(result.totals).toEqual({ [on]: { kcal: 620, protein: 22, carbs: 90, fat: 15 } });
    expect(result.entries[0]).toMatchObject({ name: "Pasta", g: 100 });
  });

  test("eleven foods are eleven writes, which Wolu holds", async () => {
    const answer = await run("logFood", { day: on, items: Array(11).fill(dinner) });
    expect(answer.writes).toHaveLength(11);
    expect(answer.summary).toBe(`Log 11 foods on ${on}`);
  });

  test.each([
    ["a day that does not exist", { day: "2026-02-30", items: [dinner] }],
    ["an unknown key", { day: on, items: [{ ...dinner, deletedAt: "x" }] }],
    ["no items", { day: on, items: [] }],
  ])("logFood with %s writes nothing", async (_, args) => {
    const answer = await run("logFood", args);
    expect(answer.code ?? answer.result.code).toBe("invalid_args");
    expect(foods()).toEqual([]);
  });

  test("a wrong choice is told the choices", async () => {
    const answer = await run("logFood", { day: on, items: [{ ...dinner, meal: "snack" }] });
    expect(answer).toMatchObject({ status: 400, message: "args/items/0/meal must be one of: breakfast, lunch, dinner, snacks" });
  });

  test("updateFood changes what is named", async () => {
    store.set("food/f1", { id: "f1", day: on, ...dinner });
    expect((await run("updateFood", { id: "f1", kcal: 500 })).result).toEqual({ id: "f1", kcal: 500 });
    expect(store.get("food/f1")).toMatchObject({ name: "Pasta", kcal: 500 });
    expect((await run("updateFood", { id: "f1", day: "" })).result.refused).toBe(" is not a day");
    expect((await run("updateFood", { id: "none", kcal: 1 })).result).toEqual({ refused: "No food with id none", code: "not_found" });
  });

  test("logMeasurement is written at midday", async () => {
    const { result } = await run("logMeasurement", { day: on, values: { weight: 80 } });
    expect(store.get(`measurements/${result.id}`)).toEqual({ id: result.id, at: `${on}T12:00:00.000Z`, values: { weight: 80 } });
    expect((await run("logMeasurement", { day: on, values: {} })).status).toBe(400);
  });

  test("setPlanDay starts a plan", async () => {
    const answer = await run("setPlanDay", { day: "Tuesday", items: [{ type: "Cardio", title: "Run", detail: "5K" }] });
    expect(titles()).toEqual([[], ["Run"], [], [], [], [], []]);
    expect(store.get("plan/week")).toMatchObject({ completions: [], createdAt: expect.any(String), updatedAt: expect.any(String) });
    expect(answer.summary).toBe("Change Tuesday's plan. Tuesday: Run (5K)");
  });

  test("setWeek keeps the other days and what was ticked", async () => {
    store.set("plan/week", { completions: ["2026-12-01"], createdAt: "2026-01-01", days: [[{ id: "a", type: "Gym", title: "Push" }], [{ id: "b", type: "Cardio", title: "Run" }], [], [], [], [], []] });
    const answer = await run("setWeek", { days: [{ day: "Monday", items: [{ type: "Gym", title: "Legs" }] }, { day: "Sunday", items: [] }] });
    expect(titles()).toEqual([["Legs"], ["Run"], [], [], [], [], []]);
    expect(store.get("plan/week")).toMatchObject({ completions: ["2026-12-01"], createdAt: "2026-01-01" });
    expect(answer.summary).toBe("Rewrite the training plan. Monday: Legs");
  });

  test("deleteFood keeps the record, marked", async () => {
    store.set("food/f1", { id: "f1", day: on, ...dinner });
    const answer = await run("deleteFood", { ids: ["f1"] });
    expect(answer.result).toEqual({ deleted: 1 });
    expect(answer.summary).toBe(`Delete a food: ${on} · Pasta · 620 kcal`);
    expect(store.get("food/f1")).toMatchObject({ name: "Pasta", deletedAt: expect.any(String) });
    expect((await run("food", { from: on })).result.entries).toEqual([]);
    expect((await run("deleteFood", { ids: ["f1"] })).result).toEqual({ refused: "No food with id f1", code: "not_found" });
  });

  test("deleteMeasurements says which, within what Wolu takes", async () => {
    for (let i = 0; i < 100; i++) store.set(`measurements/m${i}`, { at: `${on}T12:00:00.000Z`, values: { weight: 80 } });
    const answer = await run("deleteMeasurements", { ids: Array.from({ length: 100 }, (_, i) => `m${i}`) });
    expect(answer.result).toEqual({ deleted: 100 });
    expect(answer.summary).toStartWith(`Delete 100 measurements: ${on} · weight 80 kg;`);
    expect(answer.summary.length).toBe(200);
    expect(store.get("measurements/m99")!.deletedAt).toEqual(expect.any(String));
    expect((await run("deleteMeasurements", { ids: ["m1", "m1"] })).status).toBe(400);
  });
});
