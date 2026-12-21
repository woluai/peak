// The design doc always shows the same Friday evening, so its sample week never goes
// stale. Imported first in main.tsx, before anything reads the time.
const Real = Date;
const shift = new Real(2026, 11, 18, 17, 40).getTime() - Real.now();
globalThis.Date = class extends Real {
  constructor(...a: unknown[]) {
    if (a.length) super(...(a as [number]));
    else super(Real.now() + shift);
  }
  static now() { return Real.now() + shift; }
} as DateConstructor;

// Screens that focus a field when they open must not scroll this page to themselves.
const focus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function (o) { focus.call(this, { ...o, preventScroll: true }); };

export {};
