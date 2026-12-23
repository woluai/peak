// Peak — what a live workout needs from the phone: a ticking clock, a sound when rest is over, and a
// screen that stays on.

import { useEffect, useState } from "react";

/** The time now, once every `ms` while it's wanted. */
export function useNow(active = true, ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}

let audio: AudioContext | null = null;
/** Phones only allow sound that began with a tap, so ticking a set gets it ready. */
export function readySound(): void {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch { /* no sound on this device: the bar still says it */ }
}
/** Two short notes and a buzz. */
export function ring(sound: boolean): void {
  navigator.vibrate?.([120, 80, 120]);
  if (!sound || audio?.state !== "running") return;
  [784, 1047].forEach((hz, i) => {
    const at = audio!.currentTime + i * 0.17, tone = audio!.createOscillator(), level = audio!.createGain();
    tone.frequency.value = hz;
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(0.35, at + 0.015);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    tone.connect(level).connect(audio!.destination);
    tone.start(at);
    tone.stop(at + 0.17);
  });
}

/** Rings at a moment in time. One that has already passed, after a reload or a long sleep, stays quiet. */
export function useRingAt(at: number | null, sound: boolean): void {
  useEffect(() => {
    if (at == null || at < Date.now()) return;
    const id = setTimeout(() => { if (Date.now() - at < 2000) ring(sound); }, at - Date.now());
    return () => clearTimeout(id);
  }, [at, sound]);
}

/** Keeps the screen on. The browser drops the lock whenever the app is hidden, so it's asked for again on return. */
export function useAwake(on: boolean): void {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }, () => { /* low battery, or not allowed */ });
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => { gone = true; document.removeEventListener("visibilitychange", ask); void lock?.release(); };
  }, [on]);
}
