// Peak — shared screen-shell layout presets. Every top-level screen is an absolutely
// positioned, scrollable column with a fixed top/bottom safe area and a horizontal
// content gutter. These two presets replace the per-screen SCREEN/PAD (a.k.a.
// pageWrap/content) consts so the chrome stays identical across screens.

import type { CSSProperties } from "react";
import { ANIMATIONS } from "../constants/ui";

/** The scrolling screen shell: fixed top offset + bottom nav clearance + enter anim. */
const SCREEN_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  overflowY: "auto",
  padding: "58px 0 112px",
  animation: `scrIn ${ANIMATIONS.screenIn}`,
};

/** The same, with room at the end for the live bar. */
export const screenStyle = (liveBar: boolean): CSSProperties => (liveBar ? { ...SCREEN_STYLE, paddingBottom: 184 } : SCREEN_STYLE);

/** Horizontal content gutter: 24px page padding (DESIGN.md → Layout); Onboarding uses 22. */
export const contentPad = (x = 24): CSSProperties => ({ padding: `0 ${x}px` });

/** `top` for a bar that sticks under the status bar: sticky offsets count from inside the
 *  shell's 58px top padding, and the status bar is 50px tall. */
export const STICKY_TOP = -8;
