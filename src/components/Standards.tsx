// Peak — strength standards: where a lift puts you, what each rank takes at every height and age,
// and where the numbers come from. The numbers are in data/distributions/strength.ts, and the ones for
// weight and body fat in engine/composition.ts.

import { useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, Dot, GhostButton, Info, Section, labelStyle, nums, proseStyle } from "./ui";
import { GradeBar, Ladder, Mark, R, forWhom, rangeText, rankColor } from "./game";
import { LinkRow, RowText, plain } from "./list";
import { Icon, IconButton } from "./Icon";
import { Page } from "./Page";
import { count, fmtShort, setLabel } from "./feed/format";
import { GRADES, gradeOf, nextGrade, type Letter } from "../engine/game";
import { buildCohort } from "../engine";
import { HEALTHY_FAT, paceOf, type Range } from "../engine/composition";
import { MAX_REPS, bodyweightOf, kgAtScore, type LiftRank } from "../engine/ranks";
import { BENCH_BY_YEARS, LIFTERS, MAINS, NUZZO, RANKED_LIFTS, STUDIES, evidenceFor, standardFor, typicalBodyweightKg, typicalKg } from "../data/distributions/strength";
import { EXERCISE_BY_ID } from "../data/exercises";
import { categoryOf, isPerArm, type ExerciseCategory } from "../data/exerciseCatalog";
import { EPLEY_DIVISOR } from "../constants";
import { CM_PER_IN, fmtHeight, kgToDisplay, weightToKg, weightUnit } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { BuildSnapshot, Cohort, ExerciseDef, Sex, UnitSystem } from "../types";

// ── Words ────────────────────────────────────────────────────────────────────
const RANKS = GRADES.slice(1); // E has nothing to reach
/** How many people who train reach a rank: in words, and as a share for the picture. */
const CAN: Record<Letter, [words: string, share: number]> = { E: ["everyone", 1], D: ["nearly all can", 0.97], C: ["4 in 5 can", 0.8], B: ["half can", 0.5], A: ["1 in 5 can", 0.2], S: ["1 in 20 can", 0.05] };
/** ranks.test.ts holds the curve to these words. */
export const whoCan = (g: Letter): string => CAN[g][0];

type As = "target" | "result";
/** A weight in the unit on screen, in halves when it's light. Targets round toward the harder side,
 *  so lifting the number on screen always counts. */
function shown(kg: number, sys: UnitSystem, as: As, whole = false): number {
  const v = kgToDisplay(kg, sys, 3), f = !whole && Math.abs(v) < 20 ? 2 : 1;
  return (as === "target" ? Math.ceil(v * f - 1e-6) : Math.round(v * f)) / f;
}
const unitOf = (ex: ExerciseDef, sys: UnitSystem) => `\u00a0${weightUnit(sys)}${isPerArm(ex) ? "/arm" : ""}`;
/** Pull-ups at your own weight that reach a one-rep max. One is your weight; the formula starts at two. */
const repsFor = (kg: number, bodyweightKg: number) => (kg <= bodyweightKg ? 1 : Math.max(2, EPLEY_DIVISOR * (kg / bodyweightKg - 1)));
/** The other way round: how many a one-rep max is good for. */
const repsAt = (kg: number, bodyweightKg: number) => Math.max(1, Math.round(EPLEY_DIVISOR * (kg / bodyweightKg - 1)));

/** A one-rep max as something to do: "101 kg", "43 kg/arm", and for a pull-up "10 reps", "+47 kg" or "12 kg of help". */
export function liftText(ex: ExerciseDef, kg: number, bodyweightKg: number, sys: UnitSystem, as: As = "result"): string {
  if (!ex.isBodyweight) return `${shown(kg, sys, as)}${unitOf(ex, sys)}`;
  const extra = shown(kg - bodyweightKg, sys, as, true), reps = repsFor(kg, bodyweightKg);
  if (extra < 0) return `${-extra}\u00a0${weightUnit(sys)} of help`;
  if (reps > MAX_REPS) return `+${extra}\u00a0${weightUnit(sys)}`;
  return count(as === "target" ? Math.ceil(reps - 1e-6) : repsAt(kg, bodyweightKg), "rep");
}

/** How much further a target is: "28 kg", "3 reps". */
export function gapText(ex: ExerciseDef, r: LiftRank, target: number, bodyweightKg: number, sys: UnitSystem): string {
  const reps = Math.ceil(repsFor(target, bodyweightKg) - 1e-6);
  if (ex.isBodyweight && !r.set.kg && r.kg >= bodyweightKg && reps <= MAX_REPS) return count(Math.max(1, reps - r.set.reps), "rep"); // you may weigh less than on the day
  const whole = !!ex.isBodyweight;
  return `${shown(target, sys, "target", whole) - shown(r.kg, sys, "result", whole)}${unitOf(ex, sys)}`;
}

/** The weight that reaches a target in as many reps as last time: "100 kg for 8 reps". Null when there's nothing to add. */
function atSameReps(ex: ExerciseDef, r: LiftRank, target: number, bodyweightKg: number, sys: UnitSystem): string | null {
  const reps = Math.min(r.set.reps, MAX_REPS);
  if (reps < 2) return null;
  const load = kgToDisplay(target / (1 + reps / EPLEY_DIVISOR) - (ex.isBodyweight ? bodyweightKg : 0), sys, 3);
  const step = (sys === "imperial" ? 5 : 2.5) / (isPerArm(ex) ? 2 : 1);
  const kg = weightToKg(Math.ceil(load / step - 1e-6) * step, sys);
  return kg ? setLabel({ kg, reps }, !!ex.isBodyweight, sys, isPerArm(ex)) : null;
}

// ── One lift's rank ──────────────────────────────────────────────────────────
const ENOUGH = 20; // people of one sex, before a number stops being a rough guide
function isRough(exerciseId: string, sex: "male" | "female"): boolean {
  const std = standardFor(exerciseId)!, { studies, people, women } = evidenceFor(std);
  return !!std.derived || studies < 2 || (sex === "female" ? women : people - women) < ENOUGH || (sex === "female" && !!std.note?.includes("rough"));
}
const tableSex = (sex: Sex) => (sex === "female" ? "female" : "male");

/** The next rank as a distance and a set that covers it: "12 kg to go · 87.5 × 7 does it". */
function nextText(ex: ExerciseDef, r: LiftRank, target: number, bodyweightKg: number, sys: UnitSystem): string {
  const set = atSameReps(ex, r, target, bodyweightKg, sys)?.replace(/\s(?:kg|lb)(?:\/arm)?(?= ×)/, "").replace("BW", "");
  return `${gapText(ex, r, target, bodyweightKg, sys)} to go${set ? ` · ${set} does it` : ""}`;
}

/** Where a lift puts you: its letter, the number, the set it came from and how many who train it beats. Never done,
 *  it's the lift to expect. */
function Standing({ ex, build }: { ex: ExerciseDef; build: BuildSnapshot }) {
  const { data: { unitSystem: sys }, derived } = usePeak();
  const bw = bodyweightOf(build), r = derived.lifts[ex.id], rough = isRough(ex.id, tableSex(build.sex));
  const from = r && (r.test == null ? setLabel(r.set, !!ex.isBodyweight, sys, isPerArm(ex)) : r.test ? `${r.test[0].toUpperCase()}${r.test.slice(1)} test` : "Rank test");
  const bare = r && r.test == null && !r.set.kg && r.set.reps <= MAX_REPS; // a plain set of pull-ups is the big number already
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mark g={r ? gradeOf(r.score) : null} size={72} style={{ lineHeight: 0.8 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div role="group" aria-label={r ? "Estimated one-rep max" : "Typical for you"} style={{ ...nums, fontSize: 22, lineHeight: "28px", fontWeight: 600 }}>{liftText(ex, r ? r.kg : typicalKg(ex.id, buildCohort(build))!, bw, sys, r ? "result" : "target")}</div>
          <div style={{ ...nums, fontSize: 14, lineHeight: "20px", color: C.inkDust, marginTop: 2 }}>
            {r ? <>{!bare && <>{from}{r.set.reps > MAX_REPS && `, counted as ${MAX_REPS}`} · </>}{fmtShort(r.at)}{r.old && <> · <Dot color={C.caution} /> old</>}</> : <>Typical for you{rough && " · rough guide"}</>}
          </div>
        </div>
      </div>
      {r && (
        <>
          <div style={{ ...nums, fontSize: 16, lineHeight: "24px", fontWeight: 600, margin: "16px 0 10px" }}>{r.beats < 0.05 ? "Where everyone starts" : `Stronger than ${Math.min(99, Math.round(r.beats * 100))}%`}{rough && <span style={{ fontWeight: 430, color: C.inkDust }}> · rough guide</span>}</div>
          <GradeBar score={r.score} letters />
        </>
      )}
    </>
  );
}

// ── Your lifts ───────────────────────────────────────────────────────────────
const FIRST = 6; // lifts before "Show all"
const chevron = <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>;
const rowStyle = { ...plain, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 54 } as const;

/** Every lift with a rank, the best first, and the way in to the standards. */
export function YourLifts() {
  const s = usePeak();
  const [all, setAll] = useState(false);
  const build = s.data.biometric?.build, sys = s.data.unitSystem;
  if (!build) return null;
  const who = buildCohort(build), bw = bodyweightOf(build);
  const lifts = Object.values(s.derived.lifts).sort((a, b) => Number(a.old) - Number(b.old) || b.score - a.score || b.beats - a.beats);
  return (
    <Section name="Your lifts" aside={lifts.length > 0 && "estimated 1RM"}>
      {lifts.slice(0, all ? undefined : FIRST).map((r) => {
        const ex = EXERCISE_BY_ID[r.exerciseId], next = nextGrade(r.score);
        return (
          <button key={r.exerciseId} type="button" className="pk-press" onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: ex.id } })} style={rowStyle}>
            <R g={gradeOf(r.score)} style={{ width: 24, fontSize: 17 }} />
            <RowText title={ex.name} sub={r.old ? `Last done ${fmtShort(r.at)}` : next ? `${gapText(ex, r, kgAtScore(ex.id, next.from, who)!, bw, sys)} to ${next.g}` : "Top rank"} />
            <span style={{ ...nums, fontSize: 16, fontWeight: 600 }}>{liftText(ex, r.kg, bw, sys)}</span>
            {chevron}
          </button>
        );
      })}
      {!all && lifts.length > FIRST && <GhostButton onClick={() => setAll(true)} style={{ margin: "8px 0 10px" }}>Show all {lifts.length}</GhostButton>}
      {!lifts.length && <p style={{ ...proseStyle, margin: "0 0 8px" }}>No ranked lifts yet</p>}
      <LinkRow onClick={() => s.set({ standards: ["all"] })}>Strength standards</LinkRow>
    </Section>
  );
}

// ── The pages ────────────────────────────────────────────────────────────────
type Open = (page: string) => void;

export function Standards() {
  const s = usePeak();
  const build = s.data.biometric?.build, page = s.standards[s.standards.length - 1];
  if (!page || !build) return null;
  const open: Open = (id) => s.set({ standards: [...s.standards, id] });
  const ex = page === "all" || page === "how" || page === "body" ? null : EXERCISE_BY_ID[page];
  const aside = ex ? <AboutLift ex={ex} build={build} open={open} />
    : page === "how" ? <AboutRanks /> : page === "body" ? <AboutBody />
    : <IconButton name="info" size={20} label="How the ranks work" onClick={() => open("how")} style={{ color: C.inkWorn }} />;
  return (
    <Page key={page} z={Z_INDEX.standards} onBack={() => s.set({ standards: s.standards.slice(0, -1) })} aside={aside} title={ex ? ex.name : page === "all" ? "Strength standards" : page === "how" ? "How the ranks work" : "Weight and body fat"}>
      {ex ? <One ex={ex} build={build} /> : page === "how" ? <How build={build} /> : page === "body" ? <BodyRanges build={build} /> : <Every build={build} open={open} />}
    </Page>
  );
}

const PARTS: ExerciseCategory[] = ["Chest", "Shoulders", "Arms", "Back", "Legs"];
/** Every lift with a standard: the typical one for you, and your letter where you have one. */
function Every({ build, open }: { build: BuildSnapshot; open: Open }) {
  const { data: { unitSystem: sys }, derived } = usePeak();
  const who = buildCohort(build);
  // A variant shares its lift's numbers, so it has a row of its own only once you've done it.
  const lifts = RANKED_LIFTS.filter((id) => !standardFor(id)!.like || derived.lifts[id]).map((id) => EXERCISE_BY_ID[id]);
  return (
    <>
      {PARTS.map((part, i) => (
        <Section key={part} name={part} top={i ? 28 : 12} aside={i ? undefined : `${build.sex === "unspecified" ? "Men, typical" : "Typical"} ${weightUnit(sys)}`}>
          <div style={{ marginTop: -8 }}>
            {lifts.filter((ex) => categoryOf(ex) === part).map((ex) => (
              <button key={ex.id} type="button" className="pk-press" onClick={() => open(ex.id)} style={{ ...rowStyle, minHeight: 44, fontSize: 16 }}>
                <R g={derived.lifts[ex.id] ? gradeOf(derived.lifts[ex.id].score) : null} style={{ width: 24, ...(derived.lifts[ex.id] ? {} : { color: C.ghost }) }} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: 560 }}>{ex.name}</span>
                {/* the unit is said once, beside the first heading */}
                <span style={{ ...nums, color: C.inkDust }}>{liftText(ex, typicalKg(ex.id, who)!, bodyweightOf(build), sys, "target").replace(/\s(?:kg|lb)/, "")}</span>
                {chevron}
              </button>
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}

/** In cm, or in inches. */
const HEIGHTS = { metric: { male: [160, 165, 170, 175, 180, 185, 190, 195, 200], female: [150, 155, 160, 165, 170, 175, 180, 185] }, imperial: { male: [62, 64, 66, 68, 70, 72, 74, 76, 78], female: [58, 60, 62, 64, 66, 68, 70, 72] } };
const AGES = [16, 20, 30, 40, 50, 60, 70, 80];

/** One lift: your rank, what each rank takes, and the same by height or by age. */
function One({ ex, build }: { ex: ExerciseDef; build: BuildSnapshot }) {
  const { data: { unitSystem: sys }, derived } = usePeak();
  const [sex, setSex] = useState<"male" | "female">(tableSex(build.sex));
  const [by, setBy] = useState<"height" | "age">("height");
  const me = buildCohort(build), bw = bodyweightOf(build), r = derived.lifts[ex.id];
  const you = sex === tableSex(build.sex), who = { ...me, sex };
  const takes = (from: number) => kgAtScore(ex.id, from, me)!;
  const next = r && nextGrade(r.score);
  const step = sys === "imperial" ? CM_PER_IN : 1;
  const lines = by === "height"
    ? withYou(HEIGHTS[sys][sex].map((v): Line => ({ at: v, who: { ...who, heightCm: v * step }, bw: typicalBodyweightKg(sex, v * step) })), you ? { at: Math.round(me.heightCm / step), who: me, bw } : null)
    : withYou(AGES.map((v): Line => ({ at: v, who: { ...who, ageYears: v }, bw: you ? bw : typicalBodyweightKg(sex, me.heightCm) })), you ? { at: me.ageYears, who: me, bw } : null);
  const unit = ex.isBodyweight ? ` · +${weightUnit(sys)}` : ""; // a pull-up's tables are weight added
  const first = (by === "age" ? "Age" : sys === "imperial" ? "Height" : "cm") + unit;
  const group = { display: "flex", gap: 6 };
  return (
    <>
      <Standing ex={ex} build={build} />
      <div style={{ marginTop: 24 }}>
        <Ladder score={r ? r.score : null} value={(from) => liftText(ex, takes(from), bw, sys, "target")} left={next ? nextText(ex, r, takes(next.from), bw, sys) : undefined} aside={whoCan} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", margin: "32px 0 12px" }}>
        <div role="group" aria-label="Table by" style={group}>
          {(["height", "age"] as const).map((x) => <Chip key={x} active={x === by} onClick={() => setBy(x)}>{x === "height" ? "Height" : "Age"}</Chip>)}
        </div>
        <div role="group" aria-label="Whose numbers" style={group}>
          {(["male", "female"] as const).map((x) => <Chip key={x} active={x === sex} onClick={() => setSex(x)}>{x === "male" ? "Men" : "Women"}</Chip>)}
        </div>
      </div>
      {!you && isRough(ex.id, sex) && <p style={{ ...labelStyle, margin: "0 0 8px", textAlign: "right" }}>Rough guide</p>}
      <Table ex={ex} sys={sys} first={first} label={by === "height" && sys === "imperial" ? (v) => fmtHeight(v * CM_PER_IN, sys) : String} lines={lines} />
    </>
  );
}

/** Who a lift is compared with and where its numbers come from. */
function AboutLift({ ex, build, open }: { ex: ExerciseDef; build: BuildSnapshot; open: Open }) {
  const { data: { unitSystem: sys } } = usePeak();
  if (!standardFor(ex.id)) return null;
  return (
    <Info title="These numbers">
      <Para>
        {ex.isBodyweight
          ? `Reps at your own weight, against ${forWhom(build, sys)} who trains. The tables give the weight added for one rep, and below zero is help from a band or a machine.`
          : `For one rep, against ${forWhom(build, sys)} who trains. Your number is an estimate from your best set.`}
        {build.sex === "unspecified" && " These are the men's numbers."}
        {ex.isBodyweight && !build.bodyweightKg && " You haven't logged your weight, so this uses the usual one at your height."}
      </Para>
      <Para>The height table is at age {build.ageYears} and the age table at {fmtHeight(build.heightCm, sys)}{ex.isBodyweight ? ", other heights at their usual weight" : ""}.</Para>
      <Evidence ex={ex} sex={tableSex(build.sex)} />
      <LinkRow onClick={() => open("how")}>How the ranks work</LinkRow>
    </Info>
  );
}

type Line = { at: number; who: Cohort; bw: number; you?: boolean }; // `bw` for a pull-up: what the weight is added to
/** The rows with your own put in its place, or marked when it's one of them. */
const withYou = (lines: Line[], mine: Line | null): Line[] =>
  mine ? [...lines.filter((x) => x.at !== mine.at), { ...mine, you: true }].sort((a, b) => a.at - b.at) : lines;

/** What each rank takes, a row for each height or age. Yours is in white with a mark. */
function Table({ ex, sys, first, label = String, lines }: { ex: ExerciseDef; sys: UnitSystem; first: string; label?: (at: number) => string; lines: Line[] }) {
  const cell = (kg: number, bodyweightKg: number) => {
    if (!ex.isBodyweight) return shown(kg, sys, "target");
    const v = shown(kg - bodyweightKg, sys, "target", true);
    return v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0";
  };
  return (
    <table style={{ ...nums, width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: 15, lineHeight: "20px" }}>
      <thead>
        <tr style={{ height: 30, whiteSpace: "nowrap" }}>
          <th scope="col" style={{ ...labelStyle, padding: 0, textAlign: "left", fontWeight: 430 }}>{first}</th>
          {RANKS.map((x) => <th key={x.g} scope="col" style={{ padding: 0, textAlign: "right" }}><R g={x.g} /></th>)}
        </tr>
      </thead>
      <tbody>
        {lines.map(({ at, who, bw, you }) => (
          <tr key={at} style={{ height: 34, color: you ? C.ink : C.inkDust, fontWeight: you ? 600 : 430 }}>
            <th scope="row" aria-label={you ? `${label(at)}, you` : undefined} style={{ position: "relative", padding: 0, textAlign: "left", fontWeight: "inherit", color: you ? C.ink : C.inkWorn }}>
              {you && <span style={{ position: "absolute", left: -12, top: 7, bottom: 7, width: 2, borderRadius: 1, background: C.accent }} />}
              {label(at)}
            </th>
            {RANKS.map((x) => <td key={x.g} style={{ padding: 0, textAlign: "right" }}>{cell(kgAtScore(ex.id, x.from, who)!, bw)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Where it comes from ──────────────────────────────────────────────────────
const MAIN = { bench: "bench press", squat: "back squat", deadlift: "deadlift" };

/** Who was tested to get one lift's numbers, and the studies themselves. */
function Evidence({ ex, sex }: { ex: ExerciseDef; sex: "male" | "female" }) {
  const std = standardFor(ex.id)!, { studies, people, women } = evidenceFor(std);
  const main = std.share[0] === 1 && std.share[1] === 1;
  const who = `${people.toLocaleString()} people, ${women || "none"} of them ${women ? "women" : "recorded as women"}`;
  const same = std.like && `It uses the numbers for the ${EXERCISE_BY_ID[std.like].name.toLowerCase()}, which is close to the same lift. `;
  return (
    <div style={{ margin: "0 0 8px" }}>
      <Para>
        {same}
        {main ? `${studies} studies tested ${who}. How it changes with height comes from ${std.of === "bench" ? "847 men in a survey of lifters" : "about 90,000 CrossFit athletes"}, and with age from ${MAINS[std.of].lifters.toLocaleString()} powerlifters.`
          : std.derived ? `It's worked out from ${std.derived}: ${studies} studies, ${who}.`
          : `${count(studies, "study").replace("studys", "studies")} tested it: ${who}. It's compared with the ${MAIN[std.of]} of the same people, or of people like them.`}
        {std.note && ` ${std.note}`}
        {isRough(ex.id, sex) && ` Take it as a rough guide${sex === "female" && women < ENOUGH && studies > 1 && !std.derived ? " for women" : ""}.`}
      </Para>
      {std.pooled && <Out href={NUZZO.url} aside={`${std.pooled[0]} studies`}>{NUZZO.by}</Out>}
      {std.by?.map((id) => <Out key={id} href={STUDIES[id].url} aside={`${STUDIES[id].people} people`}>{STUDIES[id].by}</Out>)}
      {main && <Out {...(std.of === "bench" ? SURVEY : CROSSFIT)} />}
      {main && <Out {...OPL} />}
    </div>
  );
}

const OPL = { href: "https://www.openpowerlifting.org", children: "OpenPowerlifting" };
const CROSSFIT = { href: "https://www.kaggle.com/datasets/ulrikthygepedersen/crossfit-athletes", children: "CrossFit athletes" };
const SURVEY = { href: "https://www.kaggle.com/datasets/raford2/2017-census-data-for-4chans-fitness-board", children: "2017 survey of lifters" };
/** A link out of the app. */
export const Out = ({ href, aside, children }: { href: string; aside?: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="pk-press" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 15, fontWeight: 560, color: C.ink, textDecoration: "none" }}>
    <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    {aside && <span style={{ ...nums, fontWeight: 430, color: C.inkDust }}>{aside}</span>}
    <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="out" size={20} /></span>
  </a>
);

const Para = ({ children }: { children: ReactNode }) => <p style={{ ...proseStyle, ...nums, margin: "0 0 10px", maxWidth: "42ch" }}>{children}</p>;

const YEARS = ["<½", "½–2", "3–4", "5–6", "7+"]; // short names for BENCH_BY_YEARS, in its order

/** Who can reach each letter, who that's out of, how a bench grows with the years, and the sources. */
function How({ build }: { build: BuildSnapshot }) {
  const { data: { unitSystem: sys } } = usePeak();
  const bench = build.sex === "male" ? typicalKg("barbell-bench-press", buildCohort(build)) : null;
  const top = Math.max(...BENCH_BY_YEARS.map(([, share]) => share));
  return (
    <>
      <p style={{ ...proseStyle, ...nums, margin: 0, color: C.ink }}>Compared with {forWhom(build, sys)} who trains.</p>
      <p style={{ ...proseStyle, marginTop: 2 }}>Body weight counts only on pull-ups.</p>

      <div style={{ marginTop: 24 }}>
        {[...GRADES].reverse().map(({ g }) => (
          <div key={g} style={{ ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 36, fontSize: 15 }}>
            <R g={g} style={{ width: 24, fontSize: 17 }} />
            <span aria-hidden style={{ flex: 1 }}><span style={{ display: "block", width: `${CAN[g][1] * 100}%`, height: 10, borderRadius: 3, background: rankColor(g) }} /></span>
            <span style={{ width: 96, color: C.inkDust }}>{whoCan(g)}</span>
          </div>
        ))}
      </div>

      <Section name={`Bench press by years, ${bench ? weightUnit(sys) : "% of typical"}`} top={36}>
        <div style={{ ...nums, display: "flex", alignItems: "flex-end", gap: 8, textAlign: "center" }}>
          {BENCH_BY_YEARS.map(([years, share], i) => (
            <div key={years} role="img" aria-label={`${years}: ${bench ? `${shown(bench * share, sys, "result", true)} ${weightUnit(sys)}` : `${Math.round(share * 100)}%`}`} style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{bench ? shown(bench * share, sys, "result", true) : Math.round(share * 100)}</div>
              <div style={{ height: (share / top) * 72, borderRadius: 3, margin: "6px 0", background: C.easy }} />
              <div style={labelStyle}>{YEARS[i]}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section name="Sources">
        <Out href={NUZZO.url} aside="lab tests">Nuzzo 2024</Out>
        <Out href={STUDIES.isenmann2026.url} aside="lab tests">Isenmann 2026</Out>
        <Out {...CROSSFIT} aside="height" />
        <Out {...SURVEY} aside="height" />
        <Out {...OPL} aside="age" />
        <Out href="https://www.cdc.gov/mmwr/volumes/71/wr/mm7118a6.htm" aside="who trains">CDC</Out>
        <Out href="https://wwwn.cdc.gov/nchs/nhanes/" aside="grip strength">NHANES</Out>
        <p style={{ ...labelStyle, margin: "8px 0 0" }}>This page uses data from the OpenPowerlifting project, https://www.openpowerlifting.org.</p>
      </Section>
    </>
  );
}

/** How the numbers are made, and what a rank can't tell. */
const AboutRanks = () => (
  <Info title="The ranks">
    <Para>Only people who train count: about 1 in 3 American men and 1 in 4 women do strength work twice a week. The years chart averages 658 men.</Para>
    <Para>A one-rep max is weight × (1 + reps ÷ 30), and past {MAX_REPS} reps a set counts as {MAX_REPS}.</Para>
    <Para>Lab tests set the bench press (73 studies), squat (28) and deadlift (3), athletes' own bests add height (10 cm is about 3% more), and {LIFTERS.toLocaleString()} drug-tested powerlifters add age.</Para>
    <Para>A rank can't see how strict a rep was or how long your arms are, and most machines have none because one number means different lifts on them.</Para>
    <Para>Ethnicity isn't used: at one height and age, grip strength differs by 7% at most between American groups and about 16% within one.</Para>
  </Info>
);

/** What's healthy to weigh, how fast that can change, and how low a goal goes. */
function BodyRanges({ build: { sex, ageYears, bodyweightKg: kg } }: { build: BuildSnapshot }) {
  const { data: { unitSystem: sys } } = usePeak();
  const mine = ageYears < 40 ? 0 : ageYears < 60 ? 1 : 2;
  const pace = (to: number, share: string) => (kg ? rangeText("weight", paceOf(1, to).map((x) => x * kg) as Range, sys, 1) : share);
  const fact = (label: string, value: string) => (
    <div style={{ ...nums, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 34, fontSize: 15 }}>
      <span style={{ color: C.inkDust }}>{label}</span><span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
  return (
    <>
      <Section name="Healthy body fat" top={16}>
        <table style={{ ...nums, width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: 15, lineHeight: "20px" }}>
          <thead>
            <tr style={{ ...labelStyle, height: 30 }}>{["Age", "Men", "Women"].map((x, i) => <th key={x} scope="col" style={{ padding: 0, textAlign: i ? "right" : "left", fontWeight: 430 }}>{x}</th>)}</tr>
          </thead>
          <tbody>
            {["Under 40", "40 to 59", "60 and over"].map((age, i) => (
              <tr key={age} style={{ height: 34, color: C.inkDust }}>
                <th scope="row" style={{ position: "relative", padding: 0, textAlign: "left", fontWeight: i === mine ? 600 : 430, color: i === mine ? C.ink : C.inkWorn }}>
                  {i === mine && <span style={{ position: "absolute", left: -12, top: 7, bottom: 7, width: 2, borderRadius: 1, background: C.accent }} />}{age}
                </th>
                {(["male", "female"] as const).map((x) => <td key={x} style={{ padding: 0, textAlign: "right", ...(i === mine && x === sex && { color: C.ink, fontWeight: 600 }) }}>{rangeText("fat", HEALTHY_FAT[x][i], sys)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Section name="Healthy pace, a week" top={32}>
        {fact("Losing", pace(0, "0.5 to 1%"))}
        {fact("Gaining", pace(2, "0.25 to 0.5%"))}
      </Section>
      <Section name="Lowest goal" top={32}>
        {fact("Body fat", "5% men, 12% women")}
        {fact("Weight", "Not underweight")}
      </Section>
      <Section name="Sources" top={32}>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/10966886/" aside="body fat">Gallagher 2000</Out>
        <Out href="https://wwwn.cdc.gov/nchs/nhanes/" aside="weight, scans">NHANES</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/" aside="losing">Helms 2014</Out>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/21558571/" aside="losing">Garthe 2011</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710/" aside="gaining">Iraki 2019</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10795649/" aside="lowest limits">Jagim 2024</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8122302/" aside="against scans">Smart scales</Out>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/39671845/" aside="38 studies">Apps and eating</Out>
      </Section>
    </>
  );
}

const AboutBody = () => (
  <Info title="These ranges">
    <Para>Healthy body fat is what adults at a healthy weight carried in tests of 1,626 people in the US, the UK and Japan.</Para>
    <Para>Healthy weight is that range with your muscle, or without your body fat the middle half of 3,140 Americans your height who do strength work. Muscle for your height is set beside scans of 2,374 of them.</Para>
    <Para>Losing 0.5 to 1% of your weight a week keeps the most muscle, and gaining 0.25 to 0.5% adds the least fat.</Para>
    <Para>The lowest body fat goal is the least college wrestling allows. Home scales read 2 to 4 kg of fat too low, so watch the change.</Para>
    <Para>There's no rank, because one weight is right for one person and wrong for the next, and diet apps are linked with disordered eating.</Para>
  </Info>
);
