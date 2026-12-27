import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// The iPhone app says how much of the page the keyboard covers (RunRecorder.swift); the page ends above it (styles.css).
window.addEventListener("keyboard", (e) => {
  const covered = (e as CustomEvent<number>).detail, root = document.documentElement;
  root.style.setProperty("--keyboard", `${covered}px`);
  root.classList.toggle("typing", covered > 0);
  // Once it has settled, a field further down the page is brought back into sight.
  if (covered) setTimeout(() => document.activeElement?.scrollIntoView({ block: "nearest" }), 320);
});

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
