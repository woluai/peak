// The coach's head ("Coach head" in the Design app). In the chat it's alive: it blinks, looks about, follows your
// finger, thinks and nods along (coachLife.ts). At rest, off screen and under reduced motion it's the still drawing,
// and nothing runs.
import { useEffect, useRef, useState } from "react";
import { BLINK, HOP, MOODS, SHUT, glance, hop, lid, span, within, type Eyes, type Mood } from "./coachLife";

const EYES: Record<Eyes, { line?: boolean; d: [string, string] }> = {
  ready: { d: ["M334 455C352.6 455 360.5 472.1 360.5 512C360.5 551.9 352.6 569 334 569C315.4 569 307.5 551.9 307.5 512C307.5 472.1 315.4 455 334 455Z", "M484 458C500.1 458 507 474.2 507 512C507 549.8 500.1 566 484 566C467.9 566 461 549.8 461 512C461 474.2 467.9 458 484 458Z"] },
  noticed: { d: ["M346 443C375.4 443 388 461.3 388 504C388 546.7 375.4 565 346 565C316.6 565 304 546.7 304 504C304 461.3 316.6 443 346 443Z", "M500 446C525.9 446 537 463.4 537 504C537 544.6 525.9 562 500 562C474.1 562 463 544.6 463 504C463 463.4 474.1 446 500 446Z"] },
  pleased: { line: true, d: ["M295 532C305.92 482 362.08 482 373 532", "M449 532C458.8 484 509.2 484 519 532"] },
};
const EYE_X = [334, 484], EYE_Y = 510;
/** Seconds between looks about, how long one lasts, and how long it takes to come home. */
const REST: [number, number] = [3, 8], AWAKE: [number, number] = [2.5, 5], SETTLE = 0.6;
const BLINKS: [number, number] = [1.9, 4.6];
const PLEASED = 1.3;

const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `still` is a picture. Each new `cheer` pleases it. Under 36 px the band loses its stripe and the eyes grow a little. */
export function CoachHead({ mood = "ready", size = 34, still, cheer = 0 }: { mood?: Mood; size?: number; still?: boolean; cheer?: number }) {
  const small = size < 36, frozen = still || calm();
  const [shown, setShown] = useState<Eyes>(MOODS[mood].eyes);   // changes while they're shut
  const eyes = EYES[frozen ? MOODS[mood].eyes : shown];
  const svg = useRef<SVGSVGElement>(null), body = useRef<SVGGElement>(null), band = useRef<SVGGElement>(null), left = useRef<SVGGElement>(null), right = useRef<SVGGElement>(null);
  // Kept from one mood to the next, so nothing jumps. Times are in seconds.
  const now = useRef({ x: 0, y: 0, leanX: 0, leanY: 0, shown, blinkAt: -10, hopAt: -10, pleasedTill: 0, cheer });

  useEffect(() => {
    if (frozen) return;
    const f = now.current, h = MOODS[mood], el = svg.current!;
    let raf = 0, nap = 0, last = 0, born = 0, restAt = 0, lookAt = 0, blinkNext = 0, seen = true;
    let to = { x: 0, y: 0, speed: 20 };

    const tick = (ms: number) => {
      const t = ms / 1000, dt = last ? Math.min(t - last, 0.064) : 0;
      last = t;
      const over = t >= restAt;
      if (over) to = { x: 0, y: 0, speed: 8 };
      else if (t >= lookAt) { const g = glance(h); to = g; lookAt = t + g.hold; }
      const eye = 1 - Math.exp(-dt * to.speed), lean = 1 - Math.exp(-dt * 6);
      f.x += (to.x - f.x) * eye; f.y += (to.y - f.y) * eye;
      f.leanX += (to.x - f.leanX) * lean; f.leanY += (to.y - f.leanY) * lean;

      const want: Eyes = t < f.pleasedTill ? "pleased" : h.eyes;
      if (t - f.blinkAt >= BLINK && (want !== f.shown || (t >= blinkNext && !over))) { f.blinkAt = t; blinkNext = t + BLINK + span(BLINKS, Math.random()); }
      if (want !== f.shown && t - f.blinkAt >= BLINK * SHUT) setShown((f.shown = want));

      // Breath and nods fade in as it wakes and out as it settles, so it starts and ends on the still drawing.
      const ease = Math.max(0, Math.min(1, (t - born) * 3, h.live ? 1 : (restAt + SETTLE - t) / SETTLE));
      const jump = hop(t - f.hopAt), open = 0.06 + 0.94 * lid(t - f.blinkAt);
      const stretch = Math.sin(t * 1.75) * 0.014 * ease + jump.stretch;
      const nod = h.nod ? Math.max(0, Math.sin(t * 9)) * 7 * ease : 0;
      body.current!.setAttribute("transform", `translate(${400 + f.leanX * 12} ${650 + f.leanY * 5 + nod - jump.up * 42}) rotate(${f.leanX * 4}) scale(${1 - stretch * 0.6} ${1 + stretch}) translate(-400 -650)`);
      band.current!.setAttribute("transform", `translate(${f.x * 4} ${f.y * 6})`);
      // The eye on the side it turns to goes round the head, so it narrows.
      [left, right].forEach((r, i) => r.current!.setAttribute("transform", `translate(${EYE_X[i] + f.x * 34} ${EYE_Y + f.y * (f.y < 0 ? 24 : 34)}) scale(${1 - Math.max(0, i ? f.x : -f.x) * 0.22} ${open}) translate(${-EYE_X[i]} ${-EYE_Y})`));

      if (!over || t < restAt + SETTLE || t < f.hopAt + HOP || t < f.pleasedTill || f.shown !== h.eyes || t < f.blinkAt + BLINK) return void (raf = requestAnimationFrame(tick));
      rest();
    };
    const run = () => { if (!raf && seen) { last = 0; born = performance.now() / 1000; raf = requestAnimationFrame(tick); } };
    const wake = (seconds: number) => {
      clearTimeout(nap);
      restAt = h.live ? Infinity : Math.max(restAt, performance.now() / 1000 + seconds);
      run();
    };
    /** Back to the still drawing, until the next look about. */
    const rest = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      Object.assign(f, { x: 0, y: 0, leanX: 0, leanY: 0 });
      for (const part of [body, band, left, right]) part.current?.removeAttribute("transform");
      clearTimeout(nap);
      nap = window.setTimeout(() => { if (h.hop && Math.random() < 0.35) f.hopAt = performance.now() / 1000; wake(span(AWAKE, Math.random())); }, span(REST, Math.random()) * 1000);
    };
    const please = () => { const t = performance.now() / 1000; f.hopAt = t; f.pleasedTill = t + PLEASED; wake(PLEASED + 0.4); };

    // It watches your finger, and likes being touched.
    const point = (e: PointerEvent) => {
      const box = el.getBoundingClientRect(), x = e.clientX - (box.left + box.width / 2), y = e.clientY - (box.top + box.height / 2);
      if (!seen) return;
      if (e.type === "pointerdown" && Math.hypot(x, y) < box.width / 2) return please();
      to = { ...within({ x: x / 150, y: y / 220 }), speed: 14 };
      lookAt = performance.now() / 1000 + 1;
      wake(1.6);
    };
    // Off screen it stops where it is.
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen) return;
      seen = e.isIntersecting;
      if (seen) wake(1); else { clearTimeout(nap); cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(el);
    addEventListener("pointerdown", point, { passive: true });
    addEventListener("pointermove", point, { passive: true });
    if (f.cheer !== cheer) { f.cheer = cheer; please(); } else { if (h.hop) f.hopAt = performance.now() / 1000 + 0.35; wake(span(AWAKE, Math.random())); }
    return () => { io.disconnect(); clearTimeout(nap); cancelAnimationFrame(raf); removeEventListener("pointerdown", point); removeEventListener("pointermove", point); };
  }, [mood, frozen, cheer]);

  return (
    <svg ref={svg} width={size} height={size} viewBox="170 220 460 460" aria-hidden style={{ display: "block", flexShrink: 0, overflow: "visible" }}>
      <g ref={body}>
        <g transform="rotate(-4 400 460)">
          <path fill="#F2B384" d="M400 250C522 250 602 332 602 454C602 534 590 584 552 616C520 642 466 650 400 650C334 650 280 642 248 616C210 584 198 534 198 454C198 332 278 250 400 250Z" />
          <g fill={eyes.line ? "none" : "#1B191B"} stroke={eyes.line ? "#1B191B" : undefined} strokeWidth={25} strokeLinecap="round" transform={small ? "translate(409 512) scale(1.14 1.06) translate(-409 -512)" : undefined}>
            <g ref={left}><path d={eyes.d[0]} /></g>
            <g ref={right}><path d={eyes.d[1]} /></g>
          </g>
          <g ref={band}>
            <path fill="#3FA28F" stroke="#3FA28F" strokeWidth={small ? 18 : 16} strokeLinejoin="round" d={small ? "M231 326Q400 358 569 326C586 352 595 380 598 398Q400 432 202 398C205 380 214 352 231 326Z" : "M231 332Q400 364 569 332C584 354 593 376 597 394Q400 428 203 394C207 376 216 354 231 332Z"} />
            {!small && <path fill="none" stroke="#F1F6F5" strokeWidth={17} d="M208 362Q400 397 592 362" />}
          </g>
        </g>
      </g>
    </svg>
  );
}
