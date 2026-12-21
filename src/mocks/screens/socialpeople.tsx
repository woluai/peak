// Share step, profiles and finding people mocks. Cast and posts come from ../social.
// Invented here (not in ../social): 148 bpm average heart rate; 9% of each route end hidden;
// the shared coach line (first sentence of review.tsx's session-end line); 6:00 /km easy pace,
// 78 kg, 6.9 h sleep and 112 g protein (README persona); Theo and Priya as Alex's follow requests.
import { useState, type CSSProperties, type ReactNode } from "react";
import { BestLine, BodyLoad, ClayKey, CoachLine, SetLadder, Stats } from "../../components/feed/visuals";
import type { MockScreen } from "../kit";
import { Avatar, Icon, PEOPLE, RouteShape, postById, type PersonId, type Post } from "../social";
import { T, Page, Section, between, font, hero, label11, nums, prose, title } from "./direction";

const ACCENT = "#5eaceb";
const PAL = { accent: ACCENT, caution: "#de8f57", ramp: [] };
const TRIM = 0.09;
const HIDDEN = "Start and end hidden, so your home isn't shown.";

const css = `.sp-field{border:1px solid ${T.hair}}.sp-field:focus{border-color:${ACCENT};outline:none}.sp-field::placeholder{color:${T.ink3}}`;

const run = postById("alex-long") as Extract<Post, { km: number }>;
const samPost = postById("sam-muscleup") as Extract<Post, { kind: "strength" }>;

// ── shared bits ──────────────────────────────────────────────────────────────
const Screen = ({ tab, footer, children }: { tab?: string; footer?: ReactNode; children: ReactNode }) => (
  <Page p={PAL} tab={tab} footer={footer}>
    <style>{css}</style>
    {children}
  </Page>
);

function Button({ children, onClick, kind = "quiet", disabled, label, pressed, style }: { children: ReactNode; onClick?: () => void; kind?: "primary" | "quiet" | "plain"; disabled?: boolean; label?: string; pressed?: boolean; style?: CSSProperties }) {
  const look = { primary: [T.ink, T.ground], quiet: [T.fill, T.ink], plain: ["transparent", T.ink2] }[kind];
  return (
    <button className="dx-btn" onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={pressed} style={{ minHeight: 40, minWidth: 40, padding: "0 14px", borderRadius: 6, border: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, font: `600 14px ${font}`, background: look[0], color: disabled ? T.ink3 : look[1], whiteSpace: "nowrap", cursor: "default", ...style }}>
      {children}
    </button>
  );
}

function Segmented<V extends string>({ name, options, value, onChange }: { name: string; options: V[]; value: V; onChange: (v: V) => void }) {
  return (
    <div role="group" aria-label={name} style={{ display: "flex", padding: 2, borderRadius: 6, background: T.fill }}>
      {options.map((o) => (
        <button key={o} className="dx-btn" aria-pressed={o === value} onClick={() => onChange(o)} style={{ flex: 1, minHeight: 40, border: "none", borderRadius: 4, background: o === value ? T.overlay : "transparent", color: o === value ? T.ink : T.ink3, font: `600 13px ${font}`, cursor: "default" }}>
          {o}
        </button>
      ))}
    </div>
  );
}

const Back = ({ children }: { children?: ReactNode }) => (
  <div style={{ ...between, alignItems: "center", margin: "-8px -10px 12px", minHeight: 40 }}>
    <Button kind="plain" label="Back" style={{ padding: 0, color: T.ink }}><Icon name="back" size={24} /></Button>
    {children}
  </div>
);

const fieldStyle: CSSProperties = { width: "100%", boxSizing: "border-box", minHeight: 44, borderRadius: 6, background: T.raised, color: T.ink, padding: "11px 12px", font: `400 15px ${font}` };

const Private = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, lineHeight: "20px", color: T.ink2 }}>
    <span style={{ paddingTop: 2 }}><Icon name="lock" size={16} /></span>
    <span>{children}</span>
  </div>
);

/** Per-km pace as a line (up is faster) against the ghost easy-pace line. */
function Splits({ h = 72 }: { h?: number }) {
  const lo = 354, hi = 376;
  const y = (s: number) => 4 + ((s - lo) / (hi - lo)) * (h - 8);
  const x = (i: number) => 4 + (i / (run.splits.length - 1)) * 302;
  return (
    <div>
      <svg viewBox={`0 0 310 ${h}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Pace for each kilometre, between 5:58 and 6:12 per km">
        <path d={`M0 ${y(360)}H310`} stroke={T.ghost} strokeWidth="1.5" />
        <path d={run.splits.map((s, i) => `${i ? "L" : "M"}${x(i)} ${y(s)}`).join("")} fill="none" stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
        {run.splits.map((s, i) => <circle key={i} cx={x(i)} cy={y(s)} r="2.5" fill={T.ink} />)}
      </svg>
      <div style={{ ...label11, ...between, marginTop: 4 }}><span>km 1</span><span>Grey line: easy pace, 6:00 /km</span><span>km 13</span></div>
    </div>
  );
}

// ── share ────────────────────────────────────────────────────────────────────
function SharePreview() {
  const [caption, setCaption] = useState("");
  const [who, setWho] = useState<"Only me" | "Followers">("Only me");
  const [done, setDone] = useState<"saved" | "posted" | null>(null);
  const shared = who === "Followers";
  const pair: CSSProperties = { flex: 1, minHeight: 44 };
  return (
    <Screen>
      <h1 style={{ ...title, margin: 0 }}>Share this run?</h1>
      <p style={{ ...prose, marginTop: 4 }}>It stays in your history either way.</p>

      <div style={{ ...label11, margin: "20px 0 6px" }}>How followers would see it</div>
      <div style={{ background: T.raised, borderRadius: 10, padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar who="alex" size={32} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{PEOPLE.alex.name}</div>
            <div style={label11}>{run.when} · {run.place}</div>
          </div>
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, marginTop: 12 }}>{run.title}</div>
        {caption && <div style={{ fontSize: 13, lineHeight: "20px", marginTop: 2, overflowWrap: "anywhere" }}>{caption}</div>}
        <div style={{ marginTop: 10 }}><Stats items={run.stats} /></div>
        <RouteShape seed={run.route} h={104} trim={TRIM} />
        <BestLine>{run.best}</BestLine>
      </div>
      <div style={{ ...label11, marginTop: 8 }}>{HIDDEN}</div>

      <input className="sp-field" aria-label="Caption" placeholder="Add a caption" value={caption} maxLength={120} onChange={(e) => { setCaption(e.target.value); setDone(null); }} style={{ ...fieldStyle, marginTop: 14 }} />

      <div style={{ ...label11, margin: "14px 0 6px" }}>Who can see it</div>
      <Segmented name="Who can see it" options={["Only me", "Followers"]} value={who} onChange={(v) => { setWho(v); setDone(null); }} />

      <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <Button kind={shared ? "quiet" : "primary"} onClick={() => { setWho("Only me"); setDone("saved"); }} style={pair}>{done === "saved" ? "✓ Saved" : "Save privately"}</Button>
        <Button kind={shared ? "primary" : "quiet"} disabled={!shared} onClick={() => setDone("posted")} style={pair}>{done === "posted" ? "✓ Posted" : "Post"}</Button>
      </div>
      <div role="status" style={{ ...label11, textAlign: "center", marginTop: 8 }}>
        {done === "posted" ? "Your 12 followers can see it." : done === "saved" ? "Only you can see it." : shared ? "Posting shows it to your 12 followers." : "Choose Followers to post it."}
      </div>
    </Screen>
  );
}

type Part = "route" | "pace" | "heart" | "best" | "coach";

function SharePick() {
  const [on, setOn] = useState<Record<Part, boolean>>({ route: true, pace: true, heart: false, best: true, coach: false });
  const [ends, setEnds] = useState(false);
  const [done, setDone] = useState<"saved" | "posted" | null>(null);
  const part = (id: Part, name: string, body: ReactNode) => (
    <button className="dx-btn" aria-pressed={on[id]} aria-label={`Share ${name.toLowerCase()}`} onClick={() => { setOn({ ...on, [id]: !on[id] }); setDone(null); }} style={{ display: "block", width: "100%", minHeight: 40, textAlign: "left", background: "none", border: "none", padding: 0, marginTop: 20, color: T.ink, font: `400 13px ${font}`, cursor: "default" }}>
      <span style={{ ...between, alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: on[id] ? T.ink : T.ink3 }}>{name}</span>
        <span style={{ fontSize: 12, color: on[id] ? T.ink : T.ink3 }}>{on[id] ? "✓ Shared" : "Not shared"}</span>
      </span>
      {on[id] ? (
        <div style={{ marginTop: 6 }}>{body}</div>
      ) : (
        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 40, marginTop: 6, borderRadius: 6, border: `1px solid ${T.ghost}`, fontSize: 12, color: T.ink3 }}>Tap to share</span>
      )}
    </button>
  );
  return (
    <Screen
      footer={
        <div style={{ position: "sticky", bottom: 0, background: T.raised, borderTop: `1px solid ${T.hair}`, padding: "12px 24px 28px" }}>
          <div style={{ display: "flex", gap: 8 }}>
            <Button onClick={() => setDone("saved")} style={{ flex: 1, minHeight: 44 }}>{done === "saved" ? "✓ Saved" : "Save privately"}</Button>
            <Button kind="primary" onClick={() => setDone("posted")} style={{ flex: 1, minHeight: 44 }}>{done === "posted" ? "✓ Posted" : "Post to followers"}</Button>
          </div>
          <div role="status" style={{ ...label11, textAlign: "center", marginTop: 8 }}>{done === "saved" ? "Only you can see it." : done === "posted" ? "Your 12 followers can see it." : "Nothing is shared until you post."}</div>
        </div>
      }
    >
      <p style={{ ...prose, margin: "0 0 16px" }}>This is your post. Tap a part to share it or keep it to yourself.</p>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Avatar who="alex" />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{PEOPLE.alex.name}</div>
          <div style={label11}>{run.when} · {run.place}</div>
        </div>
      </div>
      <h1 style={{ ...title, margin: "14px 0 10px" }}>{run.title}</h1>
      <Stats items={run.stats.slice(0, 2)} size={28} />

      {part("route", "Route", <RouteShape seed={run.route} h={140} trim={ends ? 0 : TRIM} owner />)}
      {on.route && (
        <div style={{ ...between, alignItems: "center", marginTop: 4 }}>
          <span style={label11}>{ends ? "Start and end shown. Followers can see where you set off." : HIDDEN}</span>
          <Button label={ends ? "Hide start and end" : "Show start and end"} onClick={() => { setEnds(!ends); setDone(null); }}>{ends ? "Hide" : "Show"}</Button>
        </div>
      )}
      {part("pace", "Pace", <><div style={{ ...nums, fontSize: 24, fontWeight: 650, marginBottom: 6 }}>6:04<span style={{ fontSize: 12, fontWeight: 500, color: T.ink2 }}>{"\u00a0"}/km</span></div><Splits /></>)}
      {part("heart", "Heart rate", <div style={{ ...nums, fontSize: 24, fontWeight: 650 }}>148<span style={{ fontSize: 12, fontWeight: 500, color: T.ink2 }}>{"\u00a0"}bpm average</span></div>)}
      {part("best", "Best", <div style={{ marginTop: -8 }}><BestLine>{run.best}</BestLine></div>)}
      {part("coach", "Coach line", <CoachLine top={0}>First time past 12 km, and all 3 sessions done this week.</CoachLine>)}
    </Screen>
  );
}

type CardStyle = "Route" | "Distance" | "Pace";

function ShareImage() {
  const [style, setStyle] = useState<CardStyle>("Route");
  const [done, setDone] = useState<"saved" | "shared" | null>(null);
  const km = (size: number) => (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={hero(size)}>13.2</span>
      <span style={{ fontSize: 18, fontWeight: 500, color: T.ink2 }}>km</span>
    </div>
  );
  return (
    <Screen>
      <h1 style={{ ...title, margin: "0 0 16px" }}>Share as an image</h1>
      <div role="img" aria-label={`Share image, ${style.toLowerCase()} style: long run, 13.2 km in 1 h 20`} style={{ aspectRatio: "4 / 5", background: T.raised, borderRadius: 14, padding: 24, display: "flex", flexDirection: "column" }}>
        <div style={between}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Long run</span>
          <span style={label11}>Sat, Dec 19</span>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          {style === "Route" && <RouteShape seed={run.route} h={220} trim={TRIM} stroke={3.5} />}
          {style === "Distance" && km(168)}
          {style === "Pace" && <Splits h={140} />}
        </div>
        {style !== "Distance" && km(64)}
        <div style={{ ...nums, fontSize: 15, color: T.ink2, marginTop: 8 }}>1 h 20 · 6:04 /km</div>
        <BestLine>Longest run so far</BestLine>
        <div style={{ ...between, marginTop: 14 }}>
          <span style={label11}>{PEOPLE.alex.name}</span>
          <span style={{ fontSize: 13, fontWeight: 650 }}>Peak</span>
        </div>
      </div>

      <div style={{ marginTop: 16 }}><Segmented name="Image style" options={["Route", "Distance", "Pace"]} value={style} onChange={(v) => { setStyle(v); setDone(null); }} /></div>
      <div style={{ ...label11, marginTop: 8, minHeight: 14 }}>{style === "Route" ? HIDDEN : "No route or place on this image."}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <Button onClick={() => setDone("saved")} style={{ flex: 1, minHeight: 44 }}>{done === "saved" ? "✓ Saved" : "Save privately"}</Button>
        <Button kind="primary" onClick={() => setDone("shared")} style={{ flex: 1, minHeight: 44 }}><Icon name="share" size={18} />{done === "shared" ? "✓ Shared" : "Share image"}</Button>
      </div>
    </Screen>
  );
}

// ── profile ──────────────────────────────────────────────────────────────────
type Follow = "following" | "none" | "requested";
const NEXT: Record<Follow, Follow> = { following: "none", none: "requested", requested: "none" };
const FOLLOW_WORD: Record<Follow, string> = { following: "Following", none: "Follow", requested: "Requested" };

function FollowButton({ who, start = "following" }: { who: PersonId; start?: Follow }) {
  const [s, setS] = useState<Follow>(start);
  return (
    <Button kind={s === "none" ? "primary" : "quiet"} label={`${FOLLOW_WORD[s]}: ${PEOPLE[who].name}`} onClick={() => setS(NEXT[s])} style={{ fontSize: 13, minWidth: 96 }}>
      {FOLLOW_WORD[s]}
    </Button>
  );
}

const WEEKS = ["Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7", "Dec 14"];

/** Eight weeks of minutes; tap a week to read it. Cobalt only when the current week is yours. */
function Weeks({ who, h = 96 }: { who: PersonId; h?: number }) {
  const [at, setAt] = useState(7);
  const w = PEOPLE[who].weeks;
  const max = Math.max(...w);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={hero(36)}>{w[at]}</span>
        <span style={{ fontSize: 13, color: T.ink2 }}>min, {at === 7 ? "this week" : `week of ${WEEKS[at]}`}</span>
      </div>
      <div style={{ display: "flex", marginTop: 10 }}>
        {w.map((v, i) => (
          <button key={i} className="dx-btn" aria-label={`Week of ${WEEKS[i]}: ${v} minutes`} aria-pressed={i === at} onClick={() => setAt(i)} style={{ flex: 1, height: h, display: "flex", alignItems: "flex-end", justifyContent: "center", background: "none", border: "none", padding: 0, cursor: "default" }}>
            <span style={{ width: 24, height: Math.max(3, (v / max) * h), borderRadius: 3, background: i === 7 && who === "alex" ? ACCENT : i === at ? T.ink : T.ghost }} />
          </button>
        ))}
      </div>
      <div style={{ ...label11, ...between, marginTop: 6, padding: "0 8px" }}><span>{WEEKS[0]}</span><span>{WEEKS[7]}</span></div>
    </div>
  );
}

const Who = ({ id }: { id: PersonId }) => {
  const p = PEOPLE[id];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Avatar who={id} size={60} />
      <div style={{ minWidth: 0 }}>
        <h1 style={{ ...title, margin: 0 }}>{p.name}</h1>
        <div style={{ fontSize: 13, color: T.ink2 }}>{p.training}</div>
        <div style={{ ...label11, ...nums }}>{p.followers} followers · {p.following} following</div>
      </div>
    </div>
  );
};

const Best = ({ text, when }: { text: string; when: string }) => (
  <div style={{ ...between, minHeight: 26, fontSize: 13 }}>
    <span style={{ display: "flex", gap: 6 }}><span style={{ color: ACCENT }}>★</span>{text}</span>
    <span style={label11}>{when}</span>
  </div>
);

function ProfileSam() {
  const muscleUp = samPost.exercises[0];
  return (
    <Screen>
      <Back><FollowButton who="sam" /></Back>
      <Who id="sam" />
      <Section name="Last 8 weeks" top={28}><Weeks who="sam" /></Section>
      <Section name="Recent bests" top={32}>
        <Best text="Muscle-up set: 3 reps, up from 2" when="Dec 18" />
        <Best text="Dip set: 15 reps, up from 14" when="Dec 18" />
      </Section>
      <Section name="Recent workouts" top={32}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>{samPost.title}</div>
        <div style={label11}>{samPost.when} · {samPost.place}</div>
        <p style={{ fontSize: 13, lineHeight: "20px", margin: "6px 0 10px" }}>{samPost.caption}</p>
        <Stats items={samPost.stats} />
        <div style={{ ...label11, margin: "14px 0 6px" }}>{muscleUp.name}: reps per set, outlines are last time</div>
        <SetLadder sets={muscleUp.sets} prev={muscleUp.prev} bodyweight h={80} />
      </Section>
    </Screen>
  );
}

function ProfileMine() {
  const [view, setView] = useState<"Followers see" | "Only you">("Followers see");
  const mine = view === "Only you";
  const rows: [string, string][] = [["Peak Score", "on your Body tab"], ["Bodyweight", "78 kg"], ["Sleep", "6.9 h a night this week"], ["Food", "112 g protein a day this week"]];
  return (
    <Screen>
      <Back />
      <Who id="alex" />
      <div style={{ marginTop: 18 }}><Segmented name="Profile view" options={["Followers see", "Only you"]} value={view} onChange={setView} /></div>
      {mine ? (
        <Section name="Only you see" top={28}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, height: 40, fontSize: 13 }}>
              <span style={{ color: T.ink3 }}><Icon name="lock" size={16} /></span>
              <span style={{ width: 92, color: T.ink2 }}>{k}</span>
              <span style={nums}>{v}</span>
            </div>
          ))}
          <p style={prose}>These never appear on your profile or your posts.</p>
        </Section>
      ) : (
        <>
          <div style={{ marginTop: 14 }}><Private>Only you see: Peak Score, bodyweight, sleep, food</Private></div>
          <Section name="Last 8 weeks" top={28}><Weeks who="alex" /></Section>
          <Section name="Recent bests" top={32}>
            <Best text="Long run: 13.2 km, up from 12.0" when="Dec 19" />
            <Best text="Dip set: 11 reps, up from 10" when="Dec 15" />
          </Section>
          <Section name="Recent workouts" top={32}>
            {[run, postById("alex-muscleup")].map((p) => (
              <div key={p.id} style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{p.title}</div>
                <div style={{ ...label11, marginBottom: 6 }}>{p.when} · {p.place}</div>
                <Stats items={p.stats} size={20} />
              </div>
            ))}
          </Section>
        </>
      )}
    </Screen>
  );
}

function ProfileVisual() {
  const p = PEOPLE.sam;
  const muscleUp = samPost.exercises[0];
  return (
    <Screen>
      <Back>
        <span style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
          <Avatar who="sam" size={28} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</span>
        </span>
        <FollowButton who="sam" />
      </Back>
      <h1 style={{ ...title, margin: "0 0 2px" }}>{p.training}</h1>
      <div style={label11}>Muscles worked, {samPost.title.toLowerCase()}, {samPost.when.split(" · ")[0]}</div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}><BodyLoad muscles={samPost.muscles} w={150} /></div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}><ClayKey /></div>
      <div style={{ ...label11, textAlign: "center", marginTop: 6 }}>Most: {samPost.muscles.slice(0, 3).map((m) => m.label.toLowerCase()).join(", ")}</div>

      <Section name={muscleUp.name} aside="3 reps, up from 2" top={32}>
        <SetLadder sets={muscleUp.sets} prev={muscleUp.prev} bodyweight h={80} />
        <div style={{ ...label11, marginTop: 6 }}>Reps per set. Outlines are the session before.</div>
      </Section>
      <Section name="Last 8 weeks" top={32}><Weeks who="sam" h={64} /></Section>
      <div style={{ ...label11, ...nums, marginTop: 24 }}>{p.followers} followers · {p.following} following</div>
    </Screen>
  );
}

// ── people ───────────────────────────────────────────────────────────────────
const OTHERS: PersonId[] = ["maya", "jordan", "sam", "priya", "theo"];
const matches = (q: string) => OTHERS.filter((id) => PEOPLE[id].name.toLowerCase().includes(q.trim().toLowerCase()));

const Row = ({ id, children }: { id: PersonId; children: ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 56 }}>
    <Avatar who={id} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{PEOPLE[id].name}</div>
      <div style={{ ...label11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{PEOPLE[id].training}</div>
    </div>
    {children}
  </div>
);

const Search = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div style={{ position: "relative" }}>
    <span style={{ position: "absolute", left: 12, top: 12, color: T.ink3, pointerEvents: "none" }}><Icon name="search" /></span>
    <input className="sp-field" type="search" aria-label="Find someone by name" placeholder="Find someone by name" value={value} onChange={(e) => onChange(e.target.value)} style={{ ...fieldStyle, paddingLeft: 40 }} />
  </div>
);

function useCopy() {
  const [copied, setCopied] = useState(false);
  return [copied, () => setCopied(true)] as const;
}

const NoMatch = () => <p style={prose}>Nobody by that name. If they're not on Peak yet, send them your invite link.</p>;

function EmptyFollowing() {
  const [view, setView] = useState<"You" | "Following">("Following");
  const [q, setQ] = useState("");
  const [copied, copy] = useCopy();
  const found = q.trim() ? matches(q) : [];
  return (
    <Screen tab="Today">
      <Segmented name="Feed" options={["Following", "You"]} value={view} onChange={setView} />
      {view === "You" ? (
        <div style={{ marginTop: 32 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{run.title}</div>
          <div style={{ ...label11, marginBottom: 8 }}>{run.when} · {run.place}</div>
          <Stats items={run.stats} />
          <BestLine>{run.best}</BestLine>
        </div>
      ) : (
        <>
          <h1 style={{ ...title, marginTop: 32, textWrap: "balance" }}>You don't follow anyone yet</h1>
          <p style={{ ...prose, fontSize: 15, lineHeight: "22px", textWrap: "balance" }}>Your plan and coach work just as well on your own.</p>
          <Button kind="primary" onClick={copy} style={{ marginTop: 24 }}><Icon name="copy" size={18} />{copied ? "✓ Link copied" : "Copy invite link"}</Button>
          <div style={{ marginTop: 24 }}><Search value={q} onChange={setQ} /></div>
          <div style={{ marginTop: 8 }}>
            {found.map((id) => <Row key={id} id={id}><FollowButton who={id} start="none" /></Row>)}
            {q.trim() && !found.length && <NoMatch />}
          </div>
          {!q.trim() && (
            <div style={{ marginTop: 32, borderRadius: 10, border: `1px solid ${T.ghost}`, padding: "28px 24px", textAlign: "center", fontSize: 13, color: T.ink3 }}>
              Workouts from people you follow will appear here.
            </div>
          )}
        </>
      )}
    </Screen>
  );
}

function ManagePeople() {
  const [q, setQ] = useState("");
  const [requests, setRequests] = useState<PersonId[]>(["theo", "priya"]);
  const [accepted, setAccepted] = useState<PersonId[]>([]);
  const [copied, copy] = useCopy();
  const found = matches(q);
  const answer = (id: PersonId, yes: boolean) => {
    setRequests(requests.filter((r) => r !== id));
    if (yes) setAccepted([...accepted, id]);
  };
  return (
    <Screen>
      <Back />
      <h1 style={{ ...title, margin: "0 0 16px" }}>People</h1>
      <Search value={q} onChange={setQ} />

      {!q.trim() && (
        <Section name="Follow requests" aside={requests.length ? String(requests.length) : undefined} top={28}>
          {requests.map((id) => (
            <Row key={id} id={id}>
              <div style={{ display: "flex", gap: 2 }}>
                <Button label={`Accept ${PEOPLE[id].name}`} onClick={() => answer(id, true)} style={{ fontSize: 13 }}>Accept</Button>
                <Button kind="plain" label={`Decline ${PEOPLE[id].name}`} onClick={() => answer(id, false)} style={{ fontSize: 13, padding: "0 8px" }}>Decline</Button>
              </div>
            </Row>
          ))}
          <div role="status">
            {accepted.map((id) => <div key={id} style={{ fontSize: 13, color: T.ink2, minHeight: 26 }}>✓ {PEOPLE[id].name} can now see your posts.</div>)}
          </div>
          {!requests.length && <div style={{ ...label11, marginTop: 4 }}>No requests waiting.</div>}
          <div style={{ marginTop: 12 }}><Private>Only people you accept can see your workouts.</Private></div>
        </Section>
      )}

      {/* stays mounted while searching so each Follow state survives */}
      <Section name="You follow" aside={q.trim() ? undefined : "5"} top={28}>
        {OTHERS.map((id) => (
          <div key={id} style={{ display: found.includes(id) ? "block" : "none" }}>
            <Row id={id}><FollowButton who={id} /></Row>
          </div>
        ))}
        {!found.length && <NoMatch />}
      </Section>

      <div style={{ ...between, alignItems: "center", marginTop: 28 }}>
        <span style={{ ...label11, ...nums }}>{PEOPLE.alex.followers + accepted.length} followers</span>
        <Button onClick={copy} style={{ fontSize: 13 }}><Icon name="copy" size={16} />{copied ? "✓ Link copied" : "Copy invite link"}</Button>
      </div>
    </Screen>
  );
}

export const screens: MockScreen[] = [
  {
    id: "social-share",
    title: "Share after a workout",
    why: "Right after a run, sharing has to feel optional and safe: you see what goes out, and keeping it private is just as easy.",
    variants: [
      { name: "One screen", note: "Preview, caption and audience together, private until you choose Followers; fastest, but you can only share the post whole (preview sits on a raised surface).", render: () => <SharePreview /> },
      { name: "Tap to choose", note: "The post is the screen and each part switches on or off; clearest about what's shared, but longer and asks for more decisions every time.", render: () => <SharePick /> },
      { name: "Share image", note: "A 4:5 picture of the run to send outside Peak, in three styles; travels well, but has no comments or followers behind it.", render: () => <ShareImage /> },
    ],
  },
  {
    id: "social-profile",
    title: "Profile",
    why: "Tapping a person shows what they train for and how it's going, without ranking them or exposing anything private.",
    variants: [
      { name: "Sam, weeks and bests", note: "Consistency first, then bests and workouts; easy to read for any sport, but looks much the same from person to person.", render: () => <ProfileSam /> },
      { name: "Yours, as followers see it", note: "A two-way switch shows exactly what's public and what's only yours; reassuring, but it's an owner's tool more than a showcase.", render: () => <ProfileMine /> },
      { name: "Training leads", note: "The muscle map and set bars are the page and the person is one quiet row; striking for lifting, weaker for runners and riders.", render: () => <ProfileVisual /> },
    ],
  },
  {
    id: "social-people",
    title: "Finding people",
    why: "Get from nobody to a useful feed without pressure, and keep the user in control of who sees them.",
    variants: [
      { name: "Empty Following feed", note: "One honest line, an invite link and name search, with a ghost where workouts will land; calm, but offers no suggestions.", render: () => <EmptyFollowing /> },
      { name: "Requests and following", note: "One place to search, answer requests and manage who you follow; complete, but it's a settings-like page you visit rarely.", render: () => <ManagePeople /> },
    ],
  },
];
