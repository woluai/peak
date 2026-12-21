import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "../styles.css";
import { C, mono } from "../theme";
import { Phone, Strip, VariantLabel, type MockScreen } from "./kit";
import { screens as intake } from "./screens/intake";
import { screens as plan } from "./screens/plan";
import { screens as today } from "./screens/today";
import { screens as coach } from "./screens/coach";
import { screens as review } from "./screens/review";
import { screens as goals } from "./screens/goals";
import { screens as direction } from "./screens/direction";
import { screens as shell } from "./screens/shell";
import { screens as game } from "./screens/game";
import { screens as socialfeed } from "./screens/socialfeed";
import { screens as socialpeople } from "./screens/socialpeople";
import { screens as feed } from "./screens/feed";
import { screens as vizweek } from "./screens/vizweek";
import { screens as vizbody } from "./screens/vizbody";

const groups: { label: string; screens: MockScreen[] }[] = [
  { label: "Stats and grades", screens: game },
  { label: "Social", screens: [...socialfeed, ...socialpeople] },
  { label: "Feed", screens: feed },
  { label: "Visualization", screens: [...vizweek, ...vizbody] },
  { label: "App structure", screens: shell },
  { label: "New direction", screens: direction },
  { label: "Intake", screens: intake },
  { label: "Plan", screens: plan },
  { label: "Today", screens: today },
  { label: "Coach", screens: coach },
  { label: "Review & rewards", screens: review },
  { label: "Goals & widgets", screens: goals },
];

// ?s=<screen-id> shows a single screen (handy for sharing one comparison).
const only = new URLSearchParams(location.search).get("s");

function Gallery() {
  // Sections render after load, so honour a #screen-id link once they exist.
  useEffect(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), []);
  return (
    <div style={{ display: "flex", minHeight: "100%" }}>
      <nav style={{ width: 220, flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflowY: "auto", padding: "28px 20px", borderRight: `1px solid ${C.line}` }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.ink }}>Peak mocks</div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 4, marginBottom: 20 }}>Pick a variant per screen</div>
        {groups.map((g) => (
          <div key={g.label} style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: mono, fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{g.label}</div>
            {g.screens.map((s) => (
              <a key={s.id} href={`#${s.id}`} style={{ display: "block", color: C.ink3, fontSize: 13, padding: "4px 0", textDecoration: "none" }}>{s.title}</a>
            ))}
          </div>
        ))}
      </nav>
      <main style={{ flex: 1, minWidth: 0, padding: "28px 40px 120px" }}>
        {groups.flatMap((g) => g.screens).filter((s) => !only || s.id === only).map((s) => (
          <section key={s.id} id={s.id} style={{ marginBottom: 72 }}>
            <h2 style={{ margin: 0, fontSize: 24, color: C.ink }}>{s.title}</h2>
            <p style={{ margin: "6px 0 24px", color: C.sub, fontSize: 14, maxWidth: 720, lineHeight: 1.5 }}>{s.why}</p>
            <div style={{ display: "flex", flexDirection: s.frame === "window" ? "column" : "row", gap: 48, overflowX: "auto", paddingBottom: 24, alignItems: "flex-start" }}>
              {s.variants.map((v, i) => (
                <div key={v.name} style={{ flexShrink: 0, padding: 11 }}>
                  <VariantLabel index={i} name={v.name} note={v.note} />
                  {s.frame === "card" ? <Strip>{v.render()}</Strip> : s.frame === "window" ? v.render() : <Phone>{v.render()}</Phone>}
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Gallery />
  </React.StrictMode>,
);
