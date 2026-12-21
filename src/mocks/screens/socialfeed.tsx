// Social feed mocks: other people's workouts, likes and comments. People, posts and numbers come
// from ../social; nothing touches the store or a server.
// Invented values (only here): which days each person trained this week (DAYS, the Sat/Fri/Thu posts
// match social.tsx), Alex's next session ("muscle-up prep, Tue 07:00"), the "now" stamp on a typed
// comment. Alex's goals (10 pull-ups, 15 dips) come from the earlier feed mocks.
import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { MockScreen } from "../kit";
import { BestLine, BodyLoad, ClayKey, CoachLine, EffortBars, SetLadder, Stats } from "../../components/feed/visuals";
import { Avatar, Icon, PEOPLE, POSTS, RouteShape, postById, type Comment, type ExerciseLine, type PersonId, type Post } from "../social";
import { T, COBALT, font, nums, hero, unit, title, between, label11, css, Btn, Page, Section } from "./direction";

const ACC = COBALT.accent;
const P = COBALT;

// ── small helpers ────────────────────────────────────────────────────────────
const first = (id: PersonId) => (id === "alex" ? "You" : PEOPLE[id].name.split(" ")[0]);
const fullName = (id: PersonId) => (id === "alex" ? "You" : PEOPLE[id].name);
const owner = (p: Post) => (p.by === "alex" ? "your" : `${first(p.by)}'s`);
const meta = (p: Post) => [p.when, p.place].filter(Boolean).join(" · ");
const theirs = POSTS.filter((p) => p.by !== "alex");

/** The three figures on one line; bare counts and lift weights carry their name ("16 sets"). */
const statLine = (p: Post) =>
  p.stats.map((x) => (x.label === "Goblet squat" ? `squat ${x.value}\u00a0${x.unit}` : `${x.value}\u00a0${x.unit ?? (x.label === "Time" ? "" : x.label.toLowerCase())}`.trim())).join(" · ");

/** "90 kg × 5, 5, 5 · 85 kg × 7, 6" */
function setText(e: ExerciseLine) {
  const g: { kg: number | null; r: number[] }[] = [];
  for (const s of e.sets) {
    const last = g[g.length - 1];
    if (last && last.kg === s.kg) last.r.push(s.reps);
    else g.push({ kg: s.kg, r: [s.reps] });
  }
  return g.map((x) => (x.kg ? `${x.kg} kg × ${x.r.join(", ")}` : `${x.r.join(", ")} reps`)).join(" · ");
}

const bare: CSSProperties = { minWidth: 40, height: 40, padding: "0 8px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, background: "none", border: "none", borderRadius: 6, cursor: "default", font: `500 13px ${font}`, color: T.ink2, ...nums };

function IconBtn({ label, onClick, pressed, children, style }: { label: string; onClick?: () => void; pressed?: boolean; children: ReactNode; style?: CSSProperties }) {
  return (
    <button className="dx-btn" aria-label={label} aria-pressed={pressed} onClick={onClick} style={{ ...bare, ...style }}>
      {children}
    </button>
  );
}

/** Likes and typed comments, held per variant. */
function useSocial() {
  const [flipped, setFlipped] = useState<string[]>([]);
  const [added, setAdded] = useState<Record<string, Comment[]>>({});
  const base = (p: Post) => p.likedBy.includes("alex");
  const liked = (p: Post) => base(p) !== flipped.includes(p.id);
  return {
    liked,
    likes: (p: Post) => p.likes + Number(liked(p)) - Number(base(p)),
    like: (p: Post) => setFlipped((f) => (f.includes(p.id) ? f.filter((x) => x !== p.id) : [...f, p.id])),
    comments: (p: Post) => [...p.comments, ...(added[p.id] ?? [])],
    say: (p: Post, text: string) => setAdded((a) => ({ ...a, [p.id]: [...(a[p.id] ?? []), { by: "alex", at: "now", text }] })),
  };
}
type Social = ReturnType<typeof useSocial>;

/** Like, comment, save. A liked heart is filled Chalk. */
function Actions({ p, s, onComment, top = 8, noSave }: { p: Post; s: Social; onComment?: () => void; top?: number; noSave?: boolean }) {
  const [saved, setSaved] = useState(false);
  const on = s.liked(p);
  const n = s.comments(p).length;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: top, marginLeft: -8 }}>
      <IconBtn label={`Like ${owner(p)} ${p.title}, ${s.likes(p)} likes`} pressed={on} onClick={() => s.like(p)} style={{ color: on ? T.ink : T.ink2, fontWeight: on ? 600 : 500 }}>
        <Icon name="like" filled={on} />
        {s.likes(p)}
      </IconBtn>
      <IconBtn label={`Comment on ${owner(p)} ${p.title}, ${n} comments`} onClick={onComment}>
        <Icon name="comment" />
        {n}
      </IconBtn>
      <span style={{ flex: 1 }} />
      {p.by !== "alex" && !noSave && (
        <IconBtn label={`${saved ? "Remove saved" : "Save"} ${owner(p)} ${p.title}`} pressed={saved} onClick={() => setSaved(!saved)} style={{ color: saved ? T.ink : T.ink2 }}>
          {saved ? "✓" : <Icon name="copy" size={18} />}
          {saved ? "Saved" : "Save"}
        </IconBtn>
      )}
    </div>
  );
}

function CommentList({ items }: { items: Comment[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {items.map((c, i) => (
        <div key={i} style={{ display: "flex", gap: 10 }}>
          <Avatar who={c.by} size={28} />
          <div style={{ minWidth: 0 }}>
            <div style={label11}>
              <span style={{ color: T.ink, fontWeight: 600, fontSize: 13 }}>{first(c.by)}</span> {c.at}
            </div>
            <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink, overflowWrap: "anywhere" }}>{c.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CommentField({ to, onSend, inputRef, autoFocus }: { to: string; onSend: (text: string) => void; inputRef?: RefObject<HTMLInputElement>; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSend(text.trim());
        setText("");
      }}
      style={{ display: "flex", alignItems: "center", gap: 8 }}
    >
      <Avatar who="alex" size={28} />
      <style>{`.sf-in:focus{outline:none;border-color:${ACC}!important}`}</style>
      <input className="sf-in" ref={inputRef} autoFocus={autoFocus} value={text} onChange={(e) => setText(e.target.value)} aria-label={`Add a comment to ${to}`} placeholder="Add a comment" style={{ flex: 1, minWidth: 0, height: 40, padding: "0 12px", borderRadius: 6, border: `1px solid ${T.hair}`, background: T.ground, color: T.ink, font: `400 13px ${font}` }} />
      <button className="dx-btn" type="submit" style={{ ...bare, color: text.trim() ? T.ink : T.ink3, fontWeight: 600 }}>
        Send
      </button>
    </form>
  );
}

function Who({ p, size = 36, aside }: { p: Post; size?: number; aside?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <Avatar who={p.by} size={size} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: size > 40 ? 17 : 15, lineHeight: "20px", fontWeight: 600 }}>{fullName(p.by)}</div>
        <div style={label11}>{meta(p)}</div>
      </div>
      {aside}
    </div>
  );
}

/** A lift's sets beside the session's load map. */
function Lift({ p, h = 72, w = 40 }: { p: Post & { kind: "strength" }; h?: number; w?: number }) {
  const e = p.exercises[0];
  return (
    <div style={{ display: "flex", gap: 20, alignItems: "flex-end" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...label11, ...nums, marginBottom: 6 }}>
          <span style={{ color: T.ink2 }}>{e.name}</span> · {setText(e)}
        </div>
        <SetLadder sets={e.sets} prev={e.prev} bodyweight={!!e.bodyweight} h={h} />
      </div>
      <BodyLoad muscles={p.muscles} w={w} />
    </div>
  );
}

/** One picture per post. Alex's and Priya's runs are about getting further, so they show efforts. */
function Visual({ p, h = 124 }: { p: Post; h?: number }) {
  if (p.kind === "strength") return <Lift p={p} />;
  if (p.by === "alex" || p.by === "priya") return <EffortBars efforts={p.efforts} sys="metric" />;
  return <RouteShape seed={p.route} h={h} />;
}

// ── social-feed ──────────────────────────────────────────────────────────────
function Entry({ p, s }: { p: Post; s: Social }) {
  const [open, setOpen] = useState(false);
  return (
    <article style={{ marginTop: 40 }}>
      <Who p={p} />
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 12 }}>{p.title}</div>
      {p.caption && <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 2 }}>{p.caption}</div>}
      <div style={{ margin: "10px 0 14px" }}>
        <Stats items={p.stats} />
      </div>
      <Visual p={p} />
      {p.best && <BestLine>{p.best}</BestLine>}
      <Actions p={p} s={s} onComment={() => setOpen(!open)} />
      {open && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 14 }}>
          <CommentList items={s.comments(p)} />
          <CommentField to={`${owner(p)} ${p.title}`} onSend={(t) => s.say(p, t)} autoFocus />
        </div>
      )}
    </article>
  );
}

function Seg({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label="Whose posts" style={{ display: "flex", padding: 2, borderRadius: 6, background: T.fill }}>
      {options.map((o) => (
        <button key={o} className="dx-btn" aria-pressed={o === value} onClick={() => onChange(o)} style={{ ...bare, flex: 1, borderRadius: 4, background: o === value ? T.overlay : "none", color: o === value ? T.ink : T.ink3, fontWeight: o === value ? 600 : 500 }}>
          {o}
        </button>
      ))}
    </div>
  );
}

const FindPeople = () => (
  <IconBtn label="Find people" style={{ color: T.ink }}>
    <Icon name="search" />
  </IconBtn>
);

function FeedOnToday() {
  const s = useSocial();
  const [who, setWho] = useState("Following");
  return (
    <Page p={P} tab="Today">
      <div style={{ ...between, alignItems: "center" }}>
        <span style={label11}>Sat Dec 19</span>
        <div style={{ display: "flex", marginRight: -10 }}>
          <FindPeople />
          <IconBtn label="Log a meal, weigh-in or session" style={{ color: T.ink, fontSize: 22, fontWeight: 400 }}>+</IconBtn>
        </div>
      </div>
      <h1 style={{ ...title, margin: 0 }}>Long run done</h1>
      <div style={{ ...nums, fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 4 }}>
        13.2{"\u00a0"}km in 1{"\u00a0"}h{"\u00a0"}20. Next: muscle-up prep, Tue 07:00.
      </div>
      <div style={{ marginTop: 24 }}>
        <Seg options={["Following", "You"]} value={who} onChange={setWho} />
      </div>
      {(who === "You" ? POSTS.filter((p) => p.by === "alex") : theirs).map((p) => (
        <Entry key={p.id} p={p} s={s} />
      ))}
    </Page>
  );
}

/** The bold one: one condensed figure and a large picture on a full-bleed raised stage. */
function BigPost({ p, s }: { p: Post; s: Social }) {
  const [open, setOpen] = useState(false);
  const lead = p.stats[p.kind === "strength" ? 2 : 0];
  return (
    <article style={{ marginTop: 48 }}>
      <Who p={p} size={48} />
      <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600, marginTop: 14 }}>{p.caption ?? p.title}</div>
      <div style={{ margin: "14px -24px 0", padding: "20px 24px", background: T.raised }}>
        <div style={between}>
          <div style={hero(56)}>
            {lead.value}
            <span style={unit}>{"\u00a0"}{lead.unit ?? lead.label.toLowerCase()}</span>
          </div>
          <div style={{ ...label11, textAlign: "right" }}>
            {p.caption ? p.title : ""}
            <br />
            {p.kind === "strength" ? `${lead.unit ? `${lead.label.toLowerCase()} ` : ""}in ${p.stats[0].value}\u00a0min` : `${p.stats[1].value} · ${p.stats[2].value}\u00a0${p.stats[2].unit}`}
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          {p.kind === "strength" ? (
            <>
              <div style={{ display: "flex", justifyContent: "center" }}>
                <BodyLoad muscles={p.muscles} w={120} />
              </div>
              <div style={{ ...label11, textAlign: "center", marginTop: 10 }}>{p.muscles.slice(0, 3).map((x) => x.label).join(" · ")}</div>
            </>
          ) : p.by === "priya" ? (
            <EffortBars efforts={p.efforts} sys="metric" h={140} />
          ) : (
            <RouteShape seed={p.route} h={210} stroke={3.5} />
          )}
        </div>
        {p.best && <BestLine>{p.best}</BestLine>}
      </div>
      <Actions p={p} s={s} onComment={() => setOpen(!open)} />
      {open && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 14 }}>
          <CommentList items={s.comments(p)} />
          <CommentField to={`${owner(p)} ${p.title}`} onSend={(t) => s.say(p, t)} autoFocus />
        </div>
      )}
    </article>
  );
}

function FeedTab() {
  const s = useSocial();
  const [only, setOnly] = useState<PersonId | null>(null);
  const people: PersonId[] = ["maya", "jordan", "sam", "priya", "theo"];
  return (
    <Page p={P} tab="Feed" tabs={["Today", "Feed", "Plan", "Body", "Coach"]}>
      <div style={{ ...between, alignItems: "center" }}>
        <h1 style={{ ...title, margin: 0 }}>Feed</h1>
        <div style={{ marginRight: -10 }}>
          <FindPeople />
        </div>
      </div>
      <div role="group" aria-label="Show posts from" style={{ display: "flex", justifyContent: "space-between", marginTop: 16, marginInline: -8 }}>
        {[null, ...people].map((id) => (
          <button key={id ?? "all"} className="dx-btn" aria-label={id ? `Posts from ${first(id)}` : "Posts from everyone"} aria-pressed={only === id} onClick={() => setOnly(id)} style={{ ...bare, flexDirection: "column", height: "auto", padding: 2, minWidth: 52, color: only === id ? T.ink : T.ink3, fontSize: 11 }}>
            <span style={{ padding: 2, borderRadius: 30, border: `2px solid ${only === id ? T.ink : "transparent"}`, display: "flex" }}>
              {id ? (
                <Avatar who={id} size={44} />
              ) : (
                <span style={{ width: 44, height: 44, borderRadius: 22, background: T.fill, display: "flex", alignItems: "center", justifyContent: "center", color: T.ink }}>
                  <Icon name="people" />
                </span>
              )}
            </span>
            {id ? first(id) : "All"}
          </button>
        ))}
      </div>
      {theirs.filter((p) => !only || p.by === only).map((p) => (
        <BigPost key={p.id} p={p} s={s} />
      ))}
    </Page>
  );
}

// Days trained Mon Dec 14 – Sat Dec 19 (0 = Mon). Listed by name, never by count.
const DAYS: [PersonId, number[]][] = [["alex", [1, 3, 5]], ["jordan", [0, 2, 4]], ["maya", [1, 3, 5]], ["priya", [1, 3]], ["sam", [0, 2, 4]], ["theo", [2]]];
const TODAY = 5;
const WEEK_COLS: CSSProperties = { display: "grid", gridTemplateColumns: "1fr repeat(7, 26px)", alignItems: "center" };

function Thumb({ p }: { p: Post }) {
  return (
    <div style={{ width: 76, flexShrink: 0, display: "flex", justifyContent: "flex-end" }}>
      {p.kind === "strength" ? <BodyLoad muscles={p.muscles} w={30} /> : <RouteShape seed={p.route} h={50} stroke={8} owner={p.by === "alex"} />}
    </div>
  );
}

function Compact({ p, s }: { p: Post; s: Social }) {
  const [open, setOpen] = useState(false);
  return (
    <article style={{ marginTop: 20, display: "flex", gap: 10 }}>
      <Avatar who={p.by} size={28} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, lineHeight: "20px" }}>
              <b style={{ fontWeight: 600 }}>{first(p.by)}</b> <span style={{ color: T.ink2 }}>{p.title}</span>
            </div>
            <div style={label11}>{meta(p).replace(/^.*?(\d\d:\d\d)/, "$1")}</div>
            <div style={{ ...nums, fontSize: 15, fontWeight: 600, marginTop: 4 }}>
              {statLine(p)}
            </div>
          </div>
          <Thumb p={p} />
        </div>
        {p.caption && <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 4 }}>{p.caption}</div>}
        {p.best && <div style={{ marginTop: -8 }}><BestLine>{p.best}</BestLine></div>}
        <Actions p={p} s={s} top={2} onComment={() => setOpen(!open)} />
        {open && (
          <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 14 }}>
            <CommentList items={s.comments(p)} />
            <CommentField to={`${owner(p)} ${p.title}`} onSend={(t) => s.say(p, t)} autoFocus />
          </div>
        )}
      </div>
    </article>
  );
}

function OneStream() {
  const s = useSocial();
  const [only, setOnly] = useState<PersonId | null>(null);
  const day = (p: Post) => (p.when.startsWith("Today") ? "Today" : p.when.split(" · ")[0]);
  const posts = POSTS.filter((p) => !only || p.by === only);
  return (
    <Page p={P} tab="Today">
      <div style={{ ...between, alignItems: "center" }}>
        <h1 style={{ ...title, margin: 0 }}>This week</h1>
        <div style={{ marginRight: -10 }}>
          <FindPeople />
        </div>
      </div>
      <div style={{ ...WEEK_COLS, marginTop: 12 }} aria-hidden>
        <span />
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} style={{ ...label11, textAlign: "center", color: i === TODAY ? T.ink : T.ink3, fontWeight: i === TODAY ? 600 : 400 }}>{d}</span>
        ))}
      </div>
      {DAYS.map(([id, days]) => (
        <button
          key={id}
          className="dx-btn"
          aria-pressed={only === id}
          aria-label={`${first(id)} trained on ${days.length} days this week. Show only these posts`}
          onClick={() => setOnly(only === id ? null : id)}
          style={{ ...bare, ...WEEK_COLS, width: "calc(100% + 16px)", marginInline: -8, color: T.ink, border: `1px solid ${only === id ? T.ink : "transparent"}`, gap: 0 }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
            <Avatar who={id} size={24} />
            {first(id)}
          </span>
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ display: "flex", justifyContent: "center" }}>
              {days.includes(i) ? (
                <span style={{ width: 8, height: 8, borderRadius: 4, background: id === "alex" && i === TODAY ? ACC : T.ink }} />
              ) : i <= TODAY ? (
                <span style={{ width: 8, height: 2, borderRadius: 1, background: T.ghost }} />
              ) : null}
            </span>
          ))}
        </button>
      ))}
      {[...new Set(posts.map(day))].map((d) => (
        <Section key={d} name={d} top={32}>
          {posts.filter((p) => day(p) === d).map((p) => (
            <Compact key={p.id} p={p} s={s} />
          ))}
        </Section>
      ))}
    </Page>
  );
}

// ── social-post ──────────────────────────────────────────────────────────────
/** Back chevron, content, and the comment field pinned to the bottom. */
function PostPage({ p, s, inputRef, children }: { p: Post; s: Social; inputRef: RefObject<HTMLInputElement>; children: ReactNode }) {
  return (
    <Page
      p={P}
      footer={
        <div style={{ position: "sticky", bottom: 0, background: T.raised, borderTop: `1px solid ${T.hair}`, padding: "12px 16px 28px" }}>
          <CommentField to={`${owner(p)} ${p.title}`} onSend={(t) => s.say(p, t)} inputRef={inputRef} />
        </div>
      }
    >
      <div style={{ display: "flex", margin: "-6px 0 12px -10px" }}>
        <IconBtn label="Back to the feed" style={{ color: T.ink }}>
          <Icon name="back" />
        </IconBtn>
      </div>
      {children}
    </Page>
  );
}

function Thread({ p, s, onComment, noSave }: { p: Post; s: Social; onComment: () => void; noSave?: boolean }) {
  const others = p.likedBy.filter((id) => id !== "alex");
  const names = [...(s.liked(p) ? (["alex"] as PersonId[]) : []), ...others];
  const rest = s.likes(p) - names.length;
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 24 }}>
        <div style={{ display: "flex" }}>
          {names.map((id, i) => (
            <Avatar key={id} who={id} size={28} style={{ marginLeft: i ? -4 : 0, boxShadow: `0 0 0 2px ${T.ground}` }} />
          ))}
        </div>
        <div style={{ ...label11, flex: 1, minWidth: 0, lineHeight: "16px" }}>
          {names.map(first).join(", ")}
          {rest > 0 ? ` and ${rest} others` : ""} liked this
        </div>
      </div>
      <Actions p={p} s={s} onComment={onComment} noSave={noSave} />
      <Section name="Comments" top={16}>
        <div style={{ marginTop: 14 }}>
          <CommentList items={s.comments(p)} />
        </div>
      </Section>
    </>
  );
}

function Splits({ splits }: { splits: number[] }) {
  const lo = 310;
  const x = (i: number) => 34 + (i / (splits.length - 1)) * 304;
  const y = (sec: number) => 8 + ((sec - lo) / 20) * 72;
  return (
    <svg viewBox="0 0 342 100" style={{ width: "100%", display: "block", marginTop: 12 }} role="img" aria-label="Pace per kilometre, between 5:14 and 5:26. Faster is higher.">
      {[310, 320, 330].map((g) => (
        <g key={g}>
          <line x1="34" x2="342" y1={y(g)} y2={y(g)} stroke={T.ghost} />
          <text x="0" y={y(g) + 4} fill={T.ink3} fontSize="11">{`5:${g - 300}`}</text>
        </g>
      ))}
      <polyline points={splits.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
      {[1, 11, 21].map((km) => (
        <text key={km} x={x(km - 1)} y="96" fill={T.ink3} fontSize="11" textAnchor={km === 21 ? "end" : "middle"}>{`${km} km`}</text>
      ))}
    </svg>
  );
}

function RunPost() {
  const s = useSocial();
  const field = useRef<HTMLInputElement>(null);
  const p = postById("maya-21k") as Post & { kind: "run" };
  return (
    <PostPage p={p} s={s} inputRef={field}>
      <Who p={p} size={44} />
      <div style={{ ...hero(64), marginTop: 24 }}>
        21.1<span style={unit}>{"\u00a0"}km</span>
      </div>
      <h1 style={{ ...title, marginTop: 8 }}>{p.title}</h1>
      <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink2, marginTop: 4, marginBottom: 12 }}>{p.caption}</div>
      <RouteShape seed={p.route} h={200} stroke={3} />
      <div style={{ marginTop: 16 }}>
        <Stats items={p.stats.slice(1)} />
      </div>
      <BestLine>{p.best}</BestLine>
      <Section name="Pace" aside="per km" top={32}>
        <Splits splits={p.splits} />
      </Section>
      <Thread p={p} s={s} onComment={() => field.current?.focus()} />
    </PostPage>
  );
}

function PushPost() {
  const s = useSocial();
  const field = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);
  const p = postById("jordan-push") as Post & { kind: "strength" };
  return (
    <PostPage p={p} s={s} inputRef={field}>
      <Who p={p} size={44} />
      <h1 style={{ ...title, marginTop: 20 }}>{p.title}</h1>
      <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink2, margin: "4px 0 16px" }}>{p.caption}</div>
      <Stats items={p.stats} />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 24, marginTop: 24 }}>
        <BodyLoad muscles={p.muscles} w={76} />
        <div style={{ flex: 1, ...nums }}>
          {p.muscles.map((x) => (
            <div key={x.group} style={{ ...between, fontSize: 13, lineHeight: "26px" }}>
              <span style={{ color: T.ink2 }}>{x.label}</span>
              <span>{Math.round(x.share * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <ClayKey />
      </div>
      <BestLine>{p.best}</BestLine>
      {p.exercises.map((e) => (
        <Section key={e.name} name={e.name} aside={`${e.sets.length} sets`} top={28}>
          <div style={{ ...nums, fontSize: 13, color: T.ink2, margin: "2px 0 8px" }}>{setText(e)}</div>
          <SetLadder sets={e.sets} prev={e.prev} bodyweight={false} h={56} />
        </Section>
      ))}
      <div style={{ ...label11, marginTop: 10 }}>Bars are load × reps. Outlines are Jordan's session before.</div>
      <div style={{ marginTop: 28 }}>
        <Btn onClick={() => setSaved(!saved)}>{saved ? "✓ Saved to your routines" : "Save as routine"}</Btn>
        <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 10, maxWidth: "38ch" }} role="status">
          {saved ? "“Push day” is in your routines. Tap again to undo." : "Saves the exercises, sets and reps. Weights start from your own numbers."}
        </div>
      </div>
      <Thread p={p} s={s} onComment={() => field.current?.focus()} noSave />
    </PostPage>
  );
}

/** Your own distance to your own target: outline = last time, cobalt = now. */
function GoalTrack({ name, was, now, goal }: { name: string; was: number; now: number; goal: number }) {
  const at = (v: number) => `calc(${(v / goal) * 100}% - 6px)`;
  const dot: CSSProperties = { position: "absolute", top: 2, width: 12, height: 12, borderRadius: 6, boxSizing: "border-box" };
  return (
    <div style={{ marginTop: 20, ...nums }}>
      <div style={{ ...between, fontSize: 13 }}>
        <span style={{ fontWeight: 600 }}>{name}</span>
        <span style={{ color: T.ink2 }}>you {now} · your target {goal}</span>
      </div>
      <div role="img" aria-label={`${name}: your best set ${now}, was ${was}, target ${goal}`} style={{ position: "relative", height: 16, margin: "8px 6px 0" }}>
        <span style={{ position: "absolute", top: 7, left: 0, right: 0, height: 2, background: T.ghost }} />
        <span style={{ ...dot, left: at(goal), border: `2px solid ${T.ink}`, background: T.ground }} />
        <span style={{ ...dot, left: at(was), border: `2px solid ${T.ink3}`, background: T.ground }} />
        <span style={{ ...dot, left: at(now), background: ACC }} />
      </div>
    </div>
  );
}

function MuscleUpPost() {
  const s = useSocial();
  const field = useRef<HTMLInputElement>(null);
  const p = postById("sam-muscleup") as Post & { kind: "strength" };
  const mu = p.exercises[0];
  return (
    <PostPage p={p} s={s} inputRef={field}>
      <Who p={p} size={44} />
      <h1 style={{ ...title, marginTop: 20 }}>{p.title}</h1>
      <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink2, margin: "4px 0 16px" }}>{p.caption}</div>
      <div style={{ ...label11, marginBottom: 6 }}>{mu.name} · {setText(mu)}. Outlines are the session before.</div>
      <SetLadder sets={mu.sets} prev={mu.prev} bodyweight h={112} />
      <BestLine>{p.best}</BestLine>
      <Section name="Your muscle-up goal" top={36}>
        <div style={{ fontSize: 15, lineHeight: "22px", marginTop: 8, ...nums }}>
          Sam: 10 pull-ups, 15 dips. You on Tuesday: 7 and 11.
        </div>
        <GoalTrack name="Strict pull-up" was={6} now={7} goal={10} />
        <GoalTrack name="Dip" was={10} now={11} goal={15} />
        <CoachLine top={20}>Sam's best sets match your two targets. You added a rep to each best set last time.</CoachLine>
      </Section>
      <Thread p={p} s={s} onComment={() => field.current?.focus()} />
    </PostPage>
  );
}

// ── social-entry ─────────────────────────────────────────────────────────────
const SAMPLE = ["maya-21k", "jordan-push", "priya-5k"].map(postById);

function Cards({ render, gap = 40 }: { render: (p: Post, s: Social) => ReactNode; gap?: number }) {
  const s = useSocial();
  return (
    <div style={{ fontFamily: font, color: T.ink, padding: "4px 4px 0", display: "flex", flexDirection: "column", gap, ["--dx-acc" as string]: ACC } as CSSProperties}>
      <style>{css}</style>
      {SAMPLE.map((p) => (
        <article key={p.id}>{render(p, s)}</article>
      ))}
    </div>
  );
}

const personFirst = (p: Post, s: Social) => (
  <>
    <Who p={p} size={44} />
    <div style={{ fontSize: 17, lineHeight: "24px", marginTop: 12 }}>{p.caption}</div>
    <div style={{ ...nums, fontSize: 13, color: T.ink2, margin: "4px 0 12px" }}>
      {p.title} · {statLine(p)}
    </div>
    <Visual p={p} h={96} />
    {p.best && <BestLine>{p.best}</BestLine>}
    <Actions p={p} s={s} />
  </>
);

const pictureFirst = (p: Post, s: Social) => (
  <>
    <div style={{ background: T.raised, borderRadius: 10, padding: 16 }}>
      {p.kind === "strength" ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
          <BodyLoad muscles={p.muscles} w={110} />
        </div>
      ) : p.by === "priya" ? (
        <EffortBars efforts={p.efforts} sys="metric" h={150} />
      ) : (
        <RouteShape seed={p.route} h={220} stroke={3.5} />
      )}
      <div style={{ marginTop: 14 }}>
        <Stats items={p.stats} size={20} />
      </div>
    </div>
    <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
      <Avatar who={p.by} size={28} />
      <div style={{ fontSize: 13, lineHeight: "20px", minWidth: 0 }}>
        <b style={{ fontWeight: 600 }}>{fullName(p.by)}</b> <span style={{ color: T.ink2 }}>{p.caption}</span>
        <div style={label11}>{p.title} · {meta(p)}</div>
      </div>
    </div>
    <Actions p={p} s={s} top={4} />
  </>
);

// The one figure that says why this post matters, and the line under it.
const LEAD: Record<string, [value: string, unit: string, line: string]> = {
  "maya-21k": ["21.1", "km", "Longest yet, 2.1 km further than before"],
  "jordan-push": ["105", "kg", "Est. 1RM bench press, up from 102 kg"],
  "priya-5k": ["5.0", "km", "First run without walking"],
};

const numberFirst = (p: Post, s: Social) => {
  const [value, u, line] = LEAD[p.id];
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar who={p.by} size={24} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>{fullName(p.by)}</span>
        <span style={label11}>{meta(p)}</span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 12 }}>
        <div style={hero(56)}>
          {value}
          <span style={unit}>{"\u00a0"}{u}</span>
        </div>
        <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "flex-end" }}>
          {p.kind === "strength" ? (
            <BodyLoad muscles={p.muscles} w={32} />
          ) : p.by === "priya" ? (
            <div style={{ width: 170 }}><EffortBars efforts={p.efforts} sys="metric" h={24} /></div>
          ) : (
            <div style={{ width: 110 }}><RouteShape seed={p.route} h={60} stroke={7} /></div>
          )}
        </div>
      </div>
      <BestLine>{line}</BestLine>
      <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 4 }}>{p.caption}</div>
      <Actions p={p} s={s} top={4} />
    </>
  );
};

export const screens: MockScreen[] = [
  {
    id: "social-feed",
    title: "Social: the feed",
    why: "Opening Peak shows that the people you follow are training, and lets you cheer or ask in one tap.",
    variants: [
      { name: "Following or You, on Today", note: "Today's result stays on top, then one switch between your people and yourself; recommended, keeps four tabs, but friends start below your own day. Follows DESIGN.md.", render: () => <FeedOnToday /> },
      { name: "Its own Feed tab", note: "People first, with a face filter and big pictures; the most social, but it breaks the four-tab rule, and bends “no cards” (#191714 stages), “one Display numeral per screen” and page padding.", render: () => <FeedTab /> },
      { name: "One stream", note: "You and your people together by day, under a who-trained-when dot grid; densest and quietest, but your own sessions compete with theirs. Follows DESIGN.md; tap a name to filter.", render: () => <OneStream /> },
    ],
  },
  {
    id: "social-post",
    title: "Social: a post",
    why: "One person's workout in full, with the conversation and one useful thing to take from it.",
    variants: [
      { name: "Run and conversation", note: "Distance, route and pace, then likes and comments with a pinned field; the plain default for any run, though the comments start below the fold. Follows DESIGN.md; route needs GPS.", render: () => <RunPost /> },
      { name: "Strength you can take", note: "Every set plus Save as routine, which copies the structure and never the weights; the most useful, and the longest scroll. Follows DESIGN.md.", render: () => <PushPost /> },
      { name: "Tied to your goal", note: "A friend's practice set beside your own targets, no ranking; motivating, but it only works when goals overlap and could sting if the gap is large. Follows DESIGN.md.", render: () => <MuscleUpPost /> },
    ],
  },
  {
    id: "social-entry",
    title: "Social: the post card",
    why: "A post has to say who, what and why it matters at a glance, with like, comment and save under it.",
    frame: "card",
    variants: [
      { name: "Person and words lead", note: "Face and caption first, numbers in one line; reads most like people talking, but the visuals are smaller. Follows DESIGN.md.", render: () => <Cards render={personFirst} /> },
      { name: "Picture leads", note: "A large visual with the person as its caption; most alive, about one post per screen. Bends “no cards” (#191714 surfaces).", render: () => <Cards render={pictureFirst} gap={32} /> },
      { name: "Number leads", note: "One condensed figure and why it matters; fastest to scan, but it needs a reason picked for every post. Bends “one Display numeral per screen”.", render: () => <Cards render={numberFirst} /> },
    ],
  },
];
