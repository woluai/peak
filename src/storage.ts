// On-device persistence for Peak's single AppData document.
//
// Two backends, picked at runtime:
//   • Native (Tauri desktop/iOS/Android) → the official Store plugin, which
//     writes a JSON file in the per-platform app-data directory. Durable, and
//     survives webview cache clears.
//   • Web / fallback → localStorage, which is still on-device for the webview.
//
// Nothing here ever talks to a network. The web path is synchronous (no first
// paint flash); the native path loads asynchronously and is awaited on mount.

const KEY = "peak.peakdata.v3";
// Everything is one file, written whole on each change, so each route, which is big and never changes, has its own.
const fileOf = (key: string) => (key.startsWith(RUN_KEY) ? `runs/${key.slice(RUN_KEY.length).replace(/[^\w-]/g, "_")}.json` : "peak.json");

// Secondary key: the in-progress live Gym session, persisted separately so a
// reload mid-workout never loses it (it is NOT scored capability data — it only
// becomes a real Session on "Finish").
export const ACTIVE_SESSION_KEY = "peak.active_session.v1";
/** The run being recorded; its GPS rows are the recorder's (gps.ts). */
export const ACTIVE_RUN_KEY = "peak.active_run.v1";
/** Before a workout's id: where that run went. */
export const RUN_KEY = "peak.run.";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// ── localStorage (web + fallback) ────────────────────────────────────────────
function lsGet<T>(key: string): T | null {
  try {
    return safeParse<T>(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function lsSet<T>(key: string, data: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false; // private mode, or the store is full
  }
}

function lsRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing else we can do */
  }
}

// ── Tauri Store plugin (lazy-loaded so the web bundle never pulls it in) ──────
type TauriStore = {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<boolean>;
  save(): Promise<void>;
};
const stores: Record<string, Promise<TauriStore>> = {};

const tauriStore = (key: string): Promise<TauriStore> =>
  (stores[fileOf(key)] ??= import("@tauri-apps/plugin-store").then((m) =>
    m.load(fileOf(key), { defaults: {}, autoSave: false }) as unknown as Promise<TauriStore>,
  ));

/** Synchronous read of any key — returns persisted data on web, or null when we
 *  must wait on the async native backend. Use to seed the very first render. */
export function loadSyncAt<T>(key: string): T | null {
  if (isTauri()) return null;
  return lsGet<T>(key);
}

/** Full read of any key. Native goes through the Store plugin (falling back to
 *  localStorage if the plugin is somehow unavailable). */
export async function loadAt<T>(key: string): Promise<T | null> {
  if (isTauri()) {
    try {
      const store = await tauriStore(key);
      const value = await store.get<T>(key);
      return value ?? null;
    } catch {
      return lsGet<T>(key);
    }
  }
  return lsGet<T>(key);
}

/** Persist a value under any key. False when it couldn't be kept, which the app has to say. */
export async function saveAt<T>(key: string, data: T): Promise<boolean> {
  if (isTauri()) {
    try {
      const store = await tauriStore(key);
      await store.set(key, data);
      await store.save();
      return true;
    } catch {
      /* fall through to localStorage so data is never silently lost */
    }
  }
  return lsSet(key, data);
}

/** Remove a key (e.g. after a live session is finished or discarded). */
export async function removeAt(key: string): Promise<void> {
  if (isTauri()) {
    try {
      const store = await tauriStore(key);
      await store.delete(key);
      await store.save();
      return;
    } catch {
      /* fall through to localStorage */
    }
  }
  lsRemove(key);
}

/** Calls back with what another tab of the web app just wrote under a key. */
export function watchAt<T>(key: string, fn: (value: T | null) => void): () => void {
  const wrote = (e: StorageEvent) => { if (e.key === key) fn(safeParse<T>(e.newValue)); };
  window.addEventListener("storage", wrote);
  return () => window.removeEventListener("storage", wrote);
}

// ── Canonical-document convenience wrappers (the single PeakData doc) ─────────
export const loadSync = <T>(): T | null => loadSyncAt<T>(KEY);
export const load = <T>(): Promise<T | null> => loadAt<T>(KEY);
export const save = <T>(data: T): Promise<boolean> => saveAt<T>(KEY, data);
export const watch = <T>(fn: (value: T | null) => void): (() => void) => watchAt<T>(KEY, fn);
