// What chat can do with Peak's records in a Wolu account, declared for Wolu and answered
// here. Peak copies its data to the account once the person turns that on; until then there
// is no `state/sync` and nothing below runs. The layout, in the shapes of ../src/types.ts,
// metric throughout:
//
//   sessions/<id>      Session            food/<id>     FoodEntry
//   measurements/<id>  Measurement        goals/<id>    GoalV3
//   routines/<id>      RoutineDef         plan/week     WeeklyPlan
//   profile/me         { name, unitSystem, foodPlan, biometric }
//   state/sync         { syncedAt }  when Peak last copied its data
//
// A deleted record stays, with `deletedAt` set: the database keeps no copy of one that is
// really deleted, and Peak has to hear about it.
//
// Logging a workout is not here: Peak scores one against the person's build and test history,
// which only the app has.
import { type Action, type ActionAnswer, type ActionData, type ActionDeclaration, ActionError, write } from "@unifiedai/sdk/server";

export const APP_ID = "peak";

type Doc = Record<string, any>;

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MEASURES = [
  "weight", "fat", "neck", "shoulders", "chest", "armLeft", "armRight", "forearmLeft", "forearmRight",
  "waist", "abdomen", "hips", "thighLeft", "thighRight", "calfLeft", "calfRight",
];

// ── argument schemas ─────────────────────────────────────────────────────────
const words = (values: string[]) => ({ type: "string", enum: values });
const text = (max: number, description?: string) => ({ type: "string", minLength: 1, maxLength: max, description });
const amount = (max: number, description?: string) => ({ type: "number", minimum: 0, maximum: max, description });
/** `pattern` isn't allowed in `params`, so `checkDay` holds the format. */
const day = (description = "The person's own calendar day, YYYY-MM-DD") => ({ type: "string", description });
const object = (required: Doc, optional: Doc = {}, description?: string) => ({
  type: "object",
  properties: { ...required, ...optional },
  required: Object.keys(required),
  additionalProperties: false,
  description,
});
const list = (items: object, minItems: number | undefined, maxItems: number) => ({ type: "array", items, minItems, maxItems });
const ids = { ...list(text(200), 1, 100), uniqueItems: true };

const foodFields = {
  name: text(120),
  meal: words(["breakfast", "lunch", "dinner", "snacks"]),
  kcal: amount(20_000),
  protein: amount(2_000, "grams"),
  carbs: amount(2_000, "grams"),
  fat: amount(2_000, "grams"),
};
const grams = { type: "number", exclusiveMinimum: 0, maximum: 20_000, description: "What it weighed in grams. Leave out when not known." };
const planItem = object(
  {
    type: words(["Gym", "Cardio", "Sport", "Mobility"]),
    title: text(80, 'Such as "Push Day" or "Run · 5K"'),
  },
  {
    detail: text(120, 'Such as "Tempo · 28 min"'),
    routineId: text(200, "Keep it when moving an item that has one"),
  },
);
const planDay = list(planItem, undefined, 8);
const range = object({ from: day() }, { to: day("The last day. Leave out for one day.") });

// ── helpers ──────────────────────────────────────────────────────────────────
const checkDay = (value: string) => {
  const at = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(at.getTime()) || at.toISOString().slice(0, 10) !== value) throw new ActionError(`${value} is not a day`, "invalid_args");
  return value;
};
const days = (args: Doc) => {
  const from = checkDay(args.from);
  const to = checkDay(args.to ?? args.from);
  if (to < from) throw new ActionError("`to` is before `from`", "invalid_args");
  return [from, to] as const;
};
const between = (field: string, from: string, to: string) => [
  { field, op: "gte" as const, value: from },
  { field, op: "lte" as const, value: to },
];
/** One page. `next`: there were more records than `limit`. */
async function page(data: ActionData, collection: string, query: Parameters<ActionData["list"]>[1]) {
  const { records, next } = await data.list(collection, query);
  return { docs: records as Doc[], more: !!next };
}

const planTitle = (items: Doc[] | undefined) => items?.map((i) => (i.detail ? `${i.title} (${i.detail})` : i.title)).join(", ") || "Rest";
const planOf = (plan: Doc | null) =>
  plan && DAYS.map((name, i) => ({ day: name, items: (plan.days?.[i] ?? []).map(({ id: _id, ...item }: Doc) => item) }));
const foodLine = (f: Doc) => `${f.name} · ${Math.round(f.kcal)} kcal`;
const measureLine = (values: Doc) =>
  Object.entries(values).map(([k, v]) => `${k} ${v}${k === "weight" ? " kg" : k === "fat" ? "%" : " cm"}`).join(", ");
/** A card line is cut at 200, and Wolu refuses a summary over 2000. */
const clip = (s: string) => (s.length > 200 ? `${s.slice(0, 199)}…` : s);

function setText(set: Doc): string {
  const parts = [
    set.weight && `${set.weight.value} ${set.weight.unit}`,
    set.reps != null && `${set.reps} reps`,
    set.durationSec != null && `${set.durationSec} s`,
    set.distanceM != null && `${set.distanceM} m`,
  ];
  return parts.filter(Boolean).join(" × ");
}

async function found(data: ActionData, collection: string, wanted: string[], what: string): Promise<Doc[]> {
  const docs = await Promise.all(wanted.map((id) => data.get(collection, id)));
  const missing = wanted.filter((_, i) => !docs[i]);
  if (missing.length) throw new ActionError(`No ${what} with id ${missing.join(", ")}`, "not_found");
  return docs as Doc[];
}

/** Marks records deleted. The summary says which: Wolu's own lines may only have an id. */
async function remove(data: ActionData, collection: string, wanted: string[], what: string, line: (doc: Doc) => string): Promise<ActionAnswer> {
  const docs = await found(data, collection, wanted, what);
  return {
    result: { deleted: wanted.length },
    writes: wanted.map((id) => write.remove(collection, id)),
    summary: clip(`Delete ${wanted.length === 1 ? `a ${what}` : `${wanted.length} ${what}s`}: ${docs.map(line).join("; ")}`),
  };
}

/** The week with some days changed. */
async function changePlan(data: ActionData, changed: Record<number, Doc[]>, title: string): Promise<ActionAnswer> {
  const old: Doc | null = await data.get("plan", "week");
  const now = new Date().toISOString();
  const next = DAYS.map((_, i) => (changed[i] ? changed[i]!.map((item) => ({ id: crypto.randomUUID(), ...item })) : old?.days?.[i] ?? []));
  const { id: _id, ...kept } = old ?? {};
  const lines = DAYS.flatMap((name, i) => (changed[i] && planTitle(old?.days?.[i]) !== planTitle(next[i]) ? [`${name}: ${planTitle(next[i])}`] : []));
  return {
    result: { plan: planOf({ days: next }) },
    writes: [write.replace("plan", "week", { completions: [], createdAt: now, ...kept, days: next, updatedAt: now })],
    summary: clip([title, ...(lines.length ? [lines.join("; ")] : [])].join(". ")),
  };
}

/** Every action refuses until Peak's data is in the account. */
function action(
  declaration: ActionDeclaration,
  run: (args: Doc, data: ActionData, sync: Doc) => ActionAnswer | Promise<ActionAnswer>,
): Action {
  return {
    ...declaration,
    async run(args, { data }) {
      const sync = await data.get("state", "sync");
      if (!sync) throw new ActionError("Peak isn't connected to this account. The person can turn that on in Peak's settings.", "app_not_connected");
      return run(args, data, sync);
    },
  };
}

// ── the actions ──────────────────────────────────────────────────────────────
export const actions: Record<string, Action> = {
  overview: action(
    {
      description: "The person's training at a glance: weekly plan, goals, food targets, latest body measurement, and when Peak last copied its data.",
      effect: "read",
      params: object({}),
    },
    async (_args, data, sync) => {
      const [profile, plan, goals, latest] = await Promise.all([
        data.get("profile", "me") as Promise<Doc | null>,
        data.get("plan", "week"),
        page(data, "goals", { orderBy: { field: "createdAt" }, limit: 50 }),
        page(data, "measurements", { orderBy: { field: "at", dir: "desc" }, limit: 1 }),
      ]);
      return {
        result: {
          syncedAt: sync.syncedAt ?? null,
          showsUnits: profile?.unitSystem ?? null,
          foodPlan: profile?.foodPlan ?? null,
          plan: planOf(plan),
          goals: goals.docs.map((g) => ({ name: g.name, target: g.target ?? null, state: g.state ?? "active" })),
          ...(goals.more ? { moreGoals: true } : {}),
          latestMeasurement: latest.docs[0] ?? null,
        },
      };
    },
  ),
  workouts: action(
    {
      description: "Workouts logged from one day to another, newest first, with every set. Weights carry their unit.",
      effect: "read",
      params: range,
    },
    async (args, data) => {
      const { docs, more } = await page(data, "sessions", { where: between("localDay", ...days(args)), orderBy: { field: "localDay", dir: "desc" }, limit: 60 });
      return {
        result: {
          workouts: docs.map((s) => ({
            id: s.id, day: s.localDay, type: s.type, title: s.title, minutes: s.durationMin ?? null, notes: s.notes,
            exercises: (s.entries ?? []).map((e: Doc) => ({ exercise: e.exerciseId, sets: (e.sets ?? []).map(setText), note: e.note })),
            cardio: s.cardio, run: s.run,
          })),
          ...(more ? { more: true } : {}),
        },
      };
    },
  ),
  food: action(
    {
      description: "Food logged from one day to another, with each day's totals.",
      effect: "read",
      params: range,
    },
    async (args, data) => {
      const { docs, more } = await page(data, "food", { where: between("day", ...days(args)), orderBy: { field: "day", dir: "desc" }, limit: 300 });
      const totals: Record<string, Record<string, number>> = {};
      for (const f of docs) {
        const sum = (totals[f.day] ??= { kcal: 0, protein: 0, carbs: 0, fat: 0 });
        for (const k of Object.keys(sum)) sum[k] = Math.round((sum[k]! + (Number(f[k]) || 0)) * 10) / 10;
      }
      // The oldest day may be cut short by the limit, so its total would be wrong.
      if (more) delete totals[docs[docs.length - 1]!.day];
      return {
        result: {
          totals,
          entries: docs.map(({ id, day, meal, name, g, kcal, protein, carbs, fat }) => ({ id, day, meal, name, g, kcal, protein, carbs, fat })),
          ...(more ? { more: true } : {}),
        },
      };
    },
  ),
  measurements: action(
    {
      description: "Body measurements from one day to another, newest first: weight in kg, fat in percent, the rest in cm.",
      effect: "read",
      params: range,
    },
    async (args, data) => {
      const [from, to] = days(args);
      const { docs, more } = await page(data, "measurements", { where: between("at", from, `${to}T23:59:59.999Z`), orderBy: { field: "at", dir: "desc" }, limit: 200 });
      return { result: { measurements: docs.map(({ id, at, values }) => ({ id, at, values })), ...(more ? { more: true } : {}) } };
    },
  ),
  logFood: action(
    {
      description: "Log what the person ate on a day. Estimate the amounts when they aren't given, and say that you did.",
      effect: "edit",
      params: object({ day: day(), items: list(object(foodFields, { g: grams }), 1, 50) }),
    },
    (args) => {
      const date = checkDay(args.day);
      const entries: Doc[] = args.items.map((item: Doc) => ({ id: crypto.randomUUID(), day: date, foodId: "chat", g: 100, ...item }));
      return {
        result: { logged: entries.map(({ id, name, kcal }) => ({ id, name, kcal })) },
        writes: entries.map((entry) => write.replace("food", entry.id, entry)),
        summary: `Log ${entries.length === 1 ? "a food" : `${entries.length} foods`} on ${date}`,
      };
    },
  ),
  updateFood: action(
    {
      description: "Change a food that is already logged. Get its id from `food`.",
      effect: "edit",
      params: object({ id: text(200) }, { day: day(), ...foodFields, g: grams }),
    },
    async ({ id, ...patch }, data) => {
      if (patch.day !== undefined) checkDay(patch.day);
      await found(data, "food", [id], "food");
      return { result: { id, ...patch }, writes: [write.patch("food", id, patch)] };
    },
  ),
  logMeasurement: action(
    {
      description: "Log body measurements: weight in kg, fat in percent, the rest in cm. Convert first.",
      effect: "edit",
      params: object({
        day: day(),
        values: {
          type: "object",
          properties: Object.fromEntries(MEASURES.map((k) => [k, { type: "number", exclusiveMinimum: 0, maximum: k === "fat" ? 100 : 700 }])),
          additionalProperties: false,
          minProperties: 1,
        },
      }),
    },
    (args) => {
      const id = crypto.randomUUID();
      return {
        result: { id, day: args.day, values: args.values },
        // Midday, so it is the same day in every timezone but the far east of the Pacific.
        writes: [write.replace("measurements", id, { id, at: `${checkDay(args.day)}T12:00:00.000Z`, values: args.values })],
      };
    },
  ),
  setPlanDay: action(
    {
      description: "Set what the weekly plan has on ONE day. An empty list makes it a rest day. For more than one day use setWeek, once.",
      effect: "edit",
      params: object({ day: words(DAYS), items: planDay }),
    },
    (args, data) => changePlan(data, { [DAYS.indexOf(args.day)]: args.items }, `Change ${args.day}'s plan`),
  ),
  setWeek: action(
    {
      description: "Rewrite the weekly training plan. Name the days to change: an empty list makes one a rest day, and a day left out stays as it is.",
      effect: "major",
      params: object({ days: list(object({ day: words(DAYS), items: planDay }), 1, 7) }),
    },
    (args, data) => changePlan(data, Object.fromEntries(args.days.map((d: Doc) => [DAYS.indexOf(d.day), d.items])), "Rewrite the training plan"),
  ),
  deleteFood: action(
    { description: "Delete logged foods. Get their ids from `food`.", effect: "major", params: object({ ids }) },
    (args, data) => remove(data, "food", args.ids, "food", (f) => `${f.day} · ${foodLine(f)}`),
  ),
  deleteMeasurements: action(
    { description: "Delete body measurements. Get their ids from `measurements`.", effect: "major", params: object({ ids }) },
    (args, data) => remove(data, "measurements", args.ids, "measurement", (m) => `${String(m.at).slice(0, 10)} · ${measureLine(m.values ?? {})}`),
  ),
};
