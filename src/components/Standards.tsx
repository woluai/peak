// Peak — strength standards: where a lift puts you, what each rank takes at every height and age,
// and where the numbers come from. The numbers are in data/distributions/strength.ts, and the ones for
// weight and body fat in engine/composition.ts.

import { useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, Section, labelStyle, nums, proseStyle } from "./ui";
import { GradeBar, Ladder, Mark, R, forWhom, rangeText } from "./game";
import { LinkRow, RowText, plain } from "./list";
import { Icon } from "./Icon";
import { Page } from "./Page";
import { count, fmtShort, setLabel } from "./feed/format";
import { GRADES, gradeOf, nextGrade, type Letter } from "../engine/game";
import { buildCohort } from "../engine";
import { HEALTHY_FAT, paceOf, type Range } from "../engine/composition";
import { MAX_REPS, bodyweightOf, kgAtScore, type LiftRank } from "../engine/ranks";
import { BENCH_BY_YEARS, LIFTERS, MAINS, NUZZO, RANKED_LIFTS, STUDIES, evidenceFor, standardFor, typicalBodyweightKg, typicalKg, whyNoStandard } from "../data/distributions/strength";
import { EXERCISE_BY_ID } from "../data/exercises";
import { categoryOf, exerciseSubtitle, isPerArm, logKindOf, type ExerciseCategory } from "../data/exerciseCatalog";
import { EPLEY_DIVISOR } from "../constants";
import { CM_PER_IN, fmtHeight, kgToDisplay, weightToKg, weightUnit } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { BuildSnapshot, Cohort, ExerciseDef, Sex, UnitSystem } from "../types";

// ── Words ────────────────────────────────────────────────────────────────────
const RANKS = GRADES.slice(1); // E has nothing to reach
const CAN: Partial<Record<Letter, string>> = { D: "nearly all can", C: "4 in 5 can", B: "half can", A: "1 in 5 can", S: "1 in 20 can" };
/** How many people who train reach a rank, in words. ranks.test.ts holds the curve to them. */
export const whoCan = (g: Letter): string => CAN[g] ?? "";
/** Who a lift is compared with. Someone who hasn't said their sex is held to the men's numbers, and told so. */
const crowd = (sex: Sex) => (sex === "female" ? "women" : "men");
export const strongerThan = (beats: number, sex: Sex): string =>
  beats < 0.05 ? "Where everyone starts" : `Stronger than ${Math.min(99, Math.round(beats * 100))}% of ${crowd(sex)} your age and height who train`;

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

/** Whether a pull-up target reads as reps at your own weight, rather than weight to add or help to take. */
const inReps = (kg: number, bodyweightKg: number) => kg >= bodyweightKg && repsFor(kg, bodyweightKg) <= MAX_REPS;

/** A one-rep max as something to do: "101 kg", "43 kg/arm", and for a pull-up "10 reps", "+47 kg" or "12 kg of help". */
export function liftText(ex: ExerciseDef, kg: number, bodyweightKg: number, sys: UnitSystem, as: As = "result"): string {
  if (!ex.isBodyweight) return `${shown(kg, sys, as)}${unitOf(ex, sys)}`;
  const extra = shown(kg - bodyweightKg, sys, as, true), reps = repsFor(kg, bodyweightKg);
  if (extra < 0) return `${-extra}\u00a0${weightUnit(sys)} of help`;
  if (reps > MAX_REPS) return `+${extra}\u00a0${weightUnit(sys)}`;
  return count(as === "target" ? Math.ceil(reps - 1e-6) : repsAt(kg, bodyweightKg), "rep");
}

/** How much further a target is: "28 kg", "3 reps". */
function gapText(ex: ExerciseDef, r: LiftRank, target: number, bodyweightKg: number, sys: UnitSystem): string {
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
/** Where a lift puts you: its letter, how many who train it beats, and what the next letter takes. Never done, it's
 *  the lift to expect; without a standard, one line says why. */
export function LiftStanding({ ex }: { ex: ExerciseDef }) {
  const { data, derived } = usePeak();
  const build = data.biometric?.build, sys = data.unitSystem;
  if (!build || logKindOf(ex) !== "reps") return null;
  const who = buildCohort(build), bw = bodyweightOf(build), typical = typicalKg(ex.id, who);
  const line = { ...proseStyle, ...nums, maxWidth: "40ch" };
  if (typical == null) return <p style={{ ...line, margin: 0 }}>{whyNoStandard(ex)}</p>;
  const people = crowd(build.sex), r = derived.lifts[ex.id];
  if (!r) {
    const about = liftText(ex, typical, bw, sys, "target"); // where B starts, so it reads the same as there
    const does = /reps?$/.test(about) ? "do" : about.endsWith("help") ? "need" : about[0] === "+" ? "add" : "lift";
    return (
      <p style={{ ...line, margin: 0 }}>
        {people[0].toUpperCase() + people.slice(1)} your age and height who train {does} about <span style={{ color: C.ink, fontWeight: 600 }}>{about.replace("+", "")}</span>{does === "do" ? "" : " for one rep"}. Log a set and you get a rank.
      </p>
    );
  }
  const next = nextGrade(r.score), target = next && kgAtScore(ex.id, next.from, who)!;
  const again = target && atSameReps(ex, r, target, bw, sys);
  const from = r.test == null ? setLabel(r.set, !!ex.isBodyweight, sys, isPerArm(ex)) : `your ${r.test ? `${r.test} ` : ""}test`;
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mark g={gradeOf(r.score)} size={72} style={{ lineHeight: 0.8 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...nums, fontSize: 17, lineHeight: "23px", fontWeight: 600 }}>{strongerThan(r.beats, build.sex)}</div>
          <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust, marginTop: 2 }}>
            {ex.isBodyweight ? "From" : `Est. 1RM ${liftText(ex, r.kg, bw, sys)}, from`} {from}, {fmtShort(r.at)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 18 }}><GradeBar score={r.score} letters /></div>
      <p style={line}>
        {next && target
          ? <><R g={next.g} /> takes {liftText(ex, target, bw, sys, "target")}, {gapText(ex, r, target, bw, sys)} more{again ? <>, such as <span style={{ whiteSpace: "nowrap" }}>{again}</span></> : ""}.</>
          : "That's the top rank."}
        {r.old && " This one is getting old, so do it again to bring it up to date."}
        {r.set.reps > MAX_REPS && ` A set past ${MAX_REPS} reps counts as ${MAX_REPS}, because long sets say less about strength.`}
      </p>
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
      {!lifts.length && <p style={{ ...proseStyle, margin: "0 0 8px" }}>Log a set of the bench press, or any other lift with a standard, and its rank shows up here.</p>}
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
  return (
    <Page key={page} z={Z_INDEX.standards} back="Back" onBack={() => s.set({ standards: s.standards.slice(0, -1) })} title={page === "all" ? "Strength standards" : page === "how" ? "How the ranks work" : page === "body" ? "Weight and body fat" : EXERCISE_BY_ID[page].name}>
      {page === "all" ? <Every build={build} open={open} /> : page === "how" ? <How build={build} /> : page === "body" ? <BodyRanges build={build} /> : <One ex={EXERCISE_BY_ID[page]} build={build} open={open} />}
    </Page>
  );
}

const PARTS: ExerciseCategory[] = ["Chest", "Shoulders", "Arms", "Back", "Legs"];
/** Every lift with a standard: the typical one for you, and your letter where you have one. */
function Every({ build, open }: { build: BuildSnapshot; open: Open }) {
  const { data: { unitSystem: sys }, derived } = usePeak();
  const who = buildCohort(build);
  return (
    <>
      <p style={proseStyle}>
        What {forWhom(build, sys)} who trains typically lifts for one rep, with your own rank beside it.
        {build.sex === "unspecified" && " You haven't said your sex, so these are the men's numbers."}
      </p>
      <div style={{ marginTop: 8 }}><LinkRow onClick={() => open("how")}>How the ranks work</LinkRow></div>
      {PARTS.map((part) => (
        <Section key={part} name={part} top={28}>
          <div style={{ marginTop: -8 }}>
            {RANKED_LIFTS.map((id) => EXERCISE_BY_ID[id]).filter((ex) => categoryOf(ex) === part).map((ex) => (
              <button key={ex.id} type="button" className="pk-press" onClick={() => open(ex.id)} style={{ ...rowStyle, minHeight: 44, fontSize: 16 }}>
                <R g={derived.lifts[ex.id] ? gradeOf(derived.lifts[ex.id].score) : null} style={{ width: 24, fontSize: 17, ...(derived.lifts[ex.id] ? {} : { color: C.ghost }) }} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: 560 }}>{ex.name}</span>
                <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{liftText(ex, typicalKg(ex.id, who)!, bodyweightOf(build), sys, "target")}</span>
                {chevron}
              </button>
            ))}
          </div>
        </Section>
      ))}
      <p style={{ ...proseStyle, marginTop: 28 }}>Leg presses, cables and most machines aren't here. The same number on two of them can be a very different lift.</p>
    </>
  );
}

/** In cm, or in inches. */
const HEIGHTS = { metric: { male: [160, 165, 170, 175, 180, 185, 190, 195, 200], female: [150, 155, 160, 165, 170, 175, 180, 185] }, imperial: { male: [62, 64, 66, 68, 70, 72, 74, 76, 78], female: [58, 60, 62, 64, 66, 68, 70, 72] } };
const AGES = [16, 20, 30, 40, 50, 60, 70, 80];

/** One lift: your rank, what each rank takes, and the same for every height and age. */
function One({ ex, build, open }: { ex: ExerciseDef; build: BuildSnapshot; open: Open }) {
  const { data: { unitSystem: sys }, derived } = usePeak();
  const [sex, setSex] = useState<"male" | "female">(build.sex === "female" ? "female" : "male");
  const me = buildCohort(build), bw = bodyweightOf(build), r = derived.lifts[ex.id], unit = weightUnit(sys);
  const you = sex === (build.sex === "female" ? "female" : "male"), who = { ...me, sex };
  const takes = (from: number) => kgAtScore(ex.id, from, me)!;
  const next = r && nextGrade(r.score);
  const togo = next && `${gapText(ex, r, takes(next.from), bw, sys)} to go`;
  const added = next && ex.isBodyweight && inReps(takes(next.from), bw) && shown(takes(next.from) - bw, sys, "target", true);
  const step = sys === "imperial" ? CM_PER_IN : 1;
  const heights = HEIGHTS[sys][sex].map((v): Line => ({ at: v, who: { ...who, heightCm: v * step }, bw: typicalBodyweightKg(sex, v * step) }));
  const ages = AGES.map((v): Line => ({ at: v, who: { ...who, ageYears: v }, bw: you ? bw : typicalBodyweightKg(sex, me.heightCm) }));
  const mine = (at: number): Line | null => (you ? { at, who: me, bw } : null);
  return (
    <>
      <div style={{ fontSize: 15, lineHeight: "22px", color: C.inkDust, marginBottom: 22 }}>{exerciseSubtitle(ex)}</div>
      <LiftStanding ex={ex} />

      <Section name="What each rank takes" aside="of people who train" top={36}>
        <Ladder score={r ? r.score : null} value={(from) => liftText(ex, takes(from), bw, sys, "target")} left={togo ? `${togo}${added ? `, or one rep with +${added}\u00a0${unit}` : ""}` : undefined} aside={whoCan} />
        <p style={proseStyle}>
          {ex.isBodyweight ? `Reps at your own weight, or the weight to add for one. For ${forWhom(build, sys)}.` : `One rep, for ${forWhom(build, sys)}.${isPerArm(ex) ? " The weight is one dumbbell." : ""}`}
          {ex.isBodyweight && !build.bodyweightKg && " You haven't logged your weight, so this uses the usual one at your height."}
          {build.sex === "unspecified" && " These are the men's numbers."}
        </p>
      </Section>

      <div role="group" aria-label="Whose numbers" style={{ display: "flex", gap: 6, marginTop: 40 }}>
        {(["male", "female"] as const).map((x) => <Chip key={x} active={x === sex} onClick={() => setSex(x)}>{x === "male" ? "Men" : "Women"}</Chip>)}
      </div>
      <Section name="By height" aside={`${ex.isBodyweight ? `added ${unit}` : `${unit}${isPerArm(ex) ? "/arm" : ""}`}, at age ${me.ageYears}`} top={24}>
        <Table ex={ex} sys={sys} first={sys === "imperial" ? "Height" : "cm"} label={(v) => (sys === "imperial" ? fmtHeight(v * CM_PER_IN, sys) : String(v))} lines={withYou(heights, mine(Math.round(me.heightCm / step)))} />
        {ex.isBodyweight && <p style={proseStyle}>Weight added for one rep. Below zero is help from a band or a machine. Other heights are at their usual weight.</p>}
      </Section>
      <Section name="By age" aside={`at ${fmtHeight(me.heightCm, sys)}`} top={32}>
        <Table ex={ex} sys={sys} first="Age" lines={withYou(ages, mine(me.ageYears))} />
      </Section>

      <Evidence ex={ex} sex={sex} />
      <div style={{ marginTop: 12 }}><LinkRow onClick={() => open("how")}>How the ranks work</LinkRow></div>
    </>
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
        <tr style={{ height: 30 }}>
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
const ENOUGH = 20; // people of one sex, before a number stops being a rough guide

/** Who was tested to get one lift's numbers, how far to trust them, and the studies themselves. */
function Evidence({ ex, sex }: { ex: ExerciseDef; sex: "male" | "female" }) {
  const std = standardFor(ex.id)!, { studies, people, women } = evidenceFor(std);
  const main = std.share[0] === 1 && std.share[1] === 1;
  const who = `${people.toLocaleString()} people, ${women || "none"} of them ${women ? "women" : "recorded as women"}`;
  const same = std.like && `It uses the numbers for the ${EXERCISE_BY_ID[std.like].name.toLowerCase()}, which is close to the same lift. `;
  const rough = !!std.derived || studies < 2 || (sex === "female" ? women : people - women) < ENOUGH;
  return (
    <Section name="Where this comes from" top={40}>
      <p style={{ ...proseStyle, ...nums, margin: "0 0 10px", maxWidth: "42ch" }}>
        {same}
        {main ? `${studies} studies tested ${who}. How it changes with height comes from ${std.of === "bench" ? "847 men in a survey of lifters" : "about 90,000 CrossFit athletes"}, and with age from ${MAINS[std.of].lifters.toLocaleString()} powerlifters.`
          : std.derived ? `It's worked out from ${std.derived}: ${studies} studies, ${who}.`
          : `${count(studies, "study").replace("studys", "studies")} tested it: ${who}. It's compared with the ${MAIN[std.of]} of the same people, or of people like them.`}
        {std.note && ` ${std.note}`}
        {rough && ` Take it as a rough guide${sex === "female" && women < ENOUGH && studies > 1 && !std.derived ? " for women" : ""}.`}
      </p>
      {std.pooled && <Out href={NUZZO.url} aside={`${std.pooled[0]} studies`}>{NUZZO.by}</Out>}
      {std.by?.map((id) => <Out key={id} href={STUDIES[id].url} aside={`${STUDIES[id].people} people`}>{STUDIES[id].by}</Out>)}
      {main && <Out {...(std.of === "bench" ? SURVEY : CROSSFIT)} />}
      {main && <Out {...OPL} />}
    </Section>
  );
}

const OPL = { href: "https://www.openpowerlifting.org", children: "OpenPowerlifting" };
const CROSSFIT = { href: "https://www.kaggle.com/datasets/ulrikthygepedersen/crossfit-athletes", children: "CrossFit athletes" };
const SURVEY = { href: "https://www.kaggle.com/datasets/raford2/2017-census-data-for-4chans-fitness-board", children: "2017 survey of lifters" };
/** A link out of the app. */
const Out = ({ href, aside, children }: { href: string; aside?: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="pk-press" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 15, fontWeight: 560, color: C.ink, textDecoration: "none" }}>
    <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    {aside && <span style={{ ...nums, fontWeight: 430, color: C.inkDust }}>{aside}</span>}
    <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="out" size={20} /></span>
  </a>
);

const Para = ({ children }: { children: ReactNode }) => <p style={{ ...proseStyle, ...nums, margin: "0 0 10px", maxWidth: "42ch" }}>{children}</p>;

/** Who the ranks compare you with, what the letters mean, and what they can't tell. */
function How({ build }: { build: BuildSnapshot }) {
  const { data: { unitSystem: sys } } = usePeak();
  const bench = build.sex === "male" ? typicalKg("barbell-bench-press", buildCohort(build)) : null;
  return (
    <>
      <Section name="Who you're compared with" top={24}>
        <Para>People who train, of your sex, height and age. Not everyone: about 1 in 3 American men and 1 in 4 women do strength work twice a week, so the middle here is well above the middle of the street.</Para>
        <Para>Your weight isn't part of it, because it's yours to change. Losing fat can't raise a rank and putting on muscle can't lower one. It belongs in your goals. Only a pull-up uses it, since you're what you lift.</Para>
      </Section>
      <Section name="What each rank means" aside="of people who train">
        {[...RANKS].reverse().map((x) => (
          <div key={x.g} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 34, fontSize: 16 }}>
            <R g={x.g} style={{ width: 24, fontSize: 17 }} /><span>{whoCan(x.g)} lift it</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 34, fontSize: 16 }}><R g="E" style={{ width: 24, fontSize: 17 }} />where everyone starts</div>
      </Section>
      <Section name="Where the numbers come from">
        <Para>What people who train lift: lab tests of the bench press in 73 studies and the squat in 28. The deadlift has only 3, so its level leans on the squat too.</Para>
        <Para>What height adds: the bests of about 90,000 CrossFit athletes, and a survey of 847 men for the bench press. Being 10 cm taller is worth about 3% on the bar, and less on the squat.</Para>
        <Para>What age does: the best results of {LIFTERS.toLocaleString()} drug-tested powerlifters.</Para>
        <Para>Every other lift: studies that tested it, compared with one of those lifts done by the same people, or by people of the same sex, age, size and training.</Para>
        <Para>Your one-rep max is your best set's weight × (1 + reps ÷ 30). Checked against 261 studies that tested both, it's right on average. On the bench press and squat it's usually within about 7% up to {MAX_REPS} reps. Longer sets scatter more, so they count as {MAX_REPS}.</Para>
      </Section>
      <Section name="How long it takes" aside={bench ? "bench press, for you" : "bench press, of typical"}>
        {BENCH_BY_YEARS.map(([years, share]) => (
          <div key={years} style={{ ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 32, fontSize: 15 }}>
            <span style={{ width: 144, flexShrink: 0, color: C.inkDust }}>{years}</span>
            <span style={{ flex: 1 }}><span style={{ display: "block", width: `${(share / 1.15) * 100}%`, height: 6, borderRadius: 3, background: C.ink }} /></span>
            <span style={{ width: 56, textAlign: "right", fontWeight: 600 }}>{bench ? `${shown(bench * share, sys, "result", true)}\u00a0${weightUnit(sys)}` : `${Math.round(share * 100)}%`}</span>
          </div>
        ))}
        <p style={proseStyle}>The average of 658 men in those studies, by how long they'd trained.{build.sex === "female" ? " Too few women have been tested this way to say." : ""}</p>
      </Section>
      <Section name="What a rank can't tell">
        <Para>How strict the rep was, how long your arms are, or how light you are for it: two people of one height with the same bench press get the same rank. Machines and cables have no rank unless studies agree on them.</Para>
        <Para>Ethnicity isn't used. At the same height and age, average grip strength in American groups differs by 7% at most, while people within any group spread by about 16%.</Para>
      </Section>
      <Section name="Sources">
        <Para>This page uses data from the OpenPowerlifting project, https://www.openpowerlifting.org.</Para>
        <Out href={NUZZO.url}>Nuzzo 2024, lab tests pooled</Out>
        <Out href={STUDIES.isenmann2026.url}>Isenmann 2026, all three lifts</Out>
        <Out {...CROSSFIT} />
        <Out {...SURVEY} />
        <Out {...OPL} />
        <Out href="https://www.cdc.gov/mmwr/volumes/71/wr/mm7118a6.htm">CDC, who does strength work</Out>
        <Out href="https://wwwn.cdc.gov/nchs/nhanes/">NHANES, grip strength and body scans</Out>
      </Section>
    </>
  );
}

/** What's healthy to weigh, how fast that can change, and why none of it is a rank. */
function BodyRanges({ build: { sex, ageYears, bodyweightKg: kg } }: { build: BuildSnapshot }) {
  const { data: { unitSystem: sys } } = usePeak();
  const mine = ageYears < 40 ? 0 : ageYears < 60 ? 1 : 2;
  const pace = (to: number) => kg && rangeText("weight", paceOf(1, to).map((x) => x * kg) as Range, sys, 1);
  return (
    <>
      <Section name="Healthy body fat" top={24}>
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
        <p style={{ ...proseStyle, ...nums }}>What adults at a healthy weight for their height carry, from tests of 1,626 people in the US, the UK and Japan.</p>
      </Section>
      <Section name="Healthy weight">
        <Para>What you'd weigh in that range with the muscle you have now. Build muscle and it moves up. Your height alone can't say, because it doesn't know what's muscle.</Para>
        <Para>Without your body fat you see what's usual instead: the middle half of 3,140 Americans your height who do strength work twice a week.</Para>
      </Section>
      <Section name="Muscle for your height">
        <Para>Your weight without its fat, beside body scans of 2,374 of the same people.</Para>
      </Section>
      <Section name="A healthy pace">
        <Para>Losing 0.5 to 1% of your weight a week keeps the most muscle{kg ? `, for you ${pace(0)}` : ""}. Gaining 0.25 to 0.5% adds the least fat{kg ? `, for you ${pace(2)}` : ""}.</Para>
      </Section>
      <Section name="How low a goal can go">
        <Para>Peak won't aim under 5% body fat for men or 12% for women, the least college wrestling lets anyone compete at. Nor under a weight that's underweight for your height.</Para>
      </Section>
      <Section name="Why there's no rank">
        <Para>A rank is for what you can do. The same weight is right for one person and wrong for the next, and diet and fitness apps are already linked with disordered eating. So these are goals, and no rank moves when you reach one.</Para>
      </Section>
      <Section name="How sure this is">
        <Para>Home scales get weight right but not body fat: three that were tested came out 2 to 4 kg of fat too low. Watch how yours changes more than the number itself.</Para>
      </Section>
      <Section name="Sources">
        <Out href="https://pubmed.ncbi.nlm.nih.gov/10966886/">Gallagher 2000, healthy body fat</Out>
        <Out href="https://wwwn.cdc.gov/nchs/nhanes/">NHANES, weight and body scans</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/">Helms 2014, losing weight</Out>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/21558571/">Garthe 2011, slow and fast loss</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710/">Iraki 2019, gaining weight</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10795649/">Jagim 2024, the lowest limits</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8122302/">Smart scales against body scans</Out>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/39671845/">Diet and fitness apps, 38 studies</Out>
      </Section>
    </>
  );
}
