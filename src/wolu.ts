// Log in with Wolu. All of it happens in the app's native half (src-tauri/plugins/wolu-account): the page hands over what
// was typed, and is told who's signed in. The only thing sent about training is what the coach asks, once you've let it
// (Settings.coachAsks). Everything else works the same without an account.

import { Channel, invoke } from "@tauri-apps/api/core";
import { isTauri } from "./storage";
import type { ModelMessage } from "./screens/coachModel";
import type { Listing } from "./screens/coachModels";
import type { CoachModel } from "./types";

export type Who = { email: string | null; name: string | null };
/** What the plan allows this period and how much is gone, across every Wolu app. Dollars, as Wolu shows it. */
export type Usage = { plan: string; used: number; limit: number; resets: string | null };
/** What a question came to: the tokens Wolu counted in what was sent, and the context of their own Qwen4 when it's on and is asked first. Missing when it isn't known. */
export type Use = { tokens?: number; room?: number };
export type Wolu = {
  /** Who's signed in, as last known. */
  account: () => Promise<Who | null>;
  /** The same, after asking Wolu. */
  check: () => Promise<Who | null>;
  /** Ask after `check`. Null when it can't be read. */
  usage: () => Promise<Usage | null>;
  /** Every model the account can use. Rejects with a Trouble. */
  models: () => Promise<Listing>;
  /** Puts a chat to `model`. When it's only the `fallback`, Qwen4 on the person's own computer goes first when it's on. `onText` hears it word by word; the whole answer comes back at the end, after `onUse`. Rejects with a Trouble. */
  ask: (model: Pick<CoachModel, "id" | "low" | "most">, fallback: boolean, messages: ModelMessage[], onText: (words: string) => void, onUse?: (use: Use) => void) => Promise<string>;
  /** These three reject with a Trouble. No one comes back when Wolu wants the email confirmed first. */
  logIn: (email: string, password: string) => Promise<Who | null>;
  signUp: (first: string, last: string, email: string, password: string) => Promise<Who | null>;
  resend: (email: string) => Promise<void>;
  /** Wolu's website, in the browser or a sheet over the app. Null when they gave up there; rejects with a Trouble. */
  browser: () => Promise<Who | null>;
  /** A code for a phone that's logged in to scan. `onStep` gets the address to draw, again when that one runs out, and null once it's scanned. Null when stopped; rejects with a Trouble. */
  qr: (onStep: (url: string | null) => void) => Promise<Who | null>;
  /** Gives up on either of those. */
  stop: () => Promise<void>;
  signOut: () => Promise<void>;
};

const call = <T>(command: string, args?: Record<string, string>) => invoke<T>(`plugin:wolu-account|${command}`, args);

/** Null in a browser and on Android, where there's no keychain to keep it in. */
export const wolu: Wolu | null = isTauri() && !/Android/.test(navigator.userAgent)
  ? {
      account: () => call("account"),
      check: () => call("check"),
      usage: () => call("usage"),
      models: () => call("models"),
      ask: async ({ id, low, most }, fallback, messages, onText, onUse) => {
        const { text, tokens, room } = await invoke<{ text: string; tokens: number | null; room: number | null }>("plugin:wolu-account|ask", { model: { id, low: !!low, most }, fallback, messages, onText: new Channel<string>(onText) });
        onUse?.({ tokens: tokens ?? undefined, room: room ?? undefined });
        return text;
      },
      logIn: (email, password) => call("log_in", { email, password }),
      signUp: (first, last, email, password) => call("sign_up", { first, last, email, password }),
      resend: (email) => call("resend", { email }),
      browser: () => call("browser"),
      qr: (onStep) => invoke("plugin:wolu-account|qr", { onStep: new Channel<string | null>(onStep) }),
      stop: () => call("stop"),
      signOut: () => call("sign_out"),
    }
  : null;

/** What went wrong, as the native half tells it: Wolu's status (0 when it wasn't reached) and its words. */
export type Trouble = { status: number; message: string };
/** What the form says: under which field (none: under the button), and the one way out it offers. */
export type Said = { field?: "email" | "password"; message: string; action?: "signin" | "retry" };

export const unconfirmed = (t: Trouble) => t.status === 403 && /confirm/i.test(t.message);

/** The same words as Wolu's own form (authErrorInfo in UnifiedApp/packages/shared/src/authErrors.js). */
export function said({ status, message }: Trouble): Said {
  if (status === 0) return { message: "You're offline. Check your connection.", action: "retry" };
  if (status === 429 || /too many/i.test(message)) return { message: "Too many attempts. Wait a minute, then try again." };
  if (status >= 500) return { message: "Wolu can't reach its server. Try again shortly.", action: "retry" };
  // A form Wolu's server won't read answers in JSON, which isn't for people.
  if (message.startsWith("{")) return /"\/password"/.test(message) ? { field: "password", message: "Use at least 6 characters." } : /"\/email"/.test(message) ? { field: "email", message: "That isn't an email address." } : { message: "Something went wrong. Try again." };
  if (/invalid (login )?credentials|invalid email or password/i.test(message)) return { field: "password", message: "Email or password is incorrect." };
  if (/already (been )?registered|already exists/i.test(message)) return { field: "email", message: "That email already has an account.", action: "signin" };
  if (/permanent email|disposable|invalid email|email address .* invalid/i.test(message)) return { field: "email", message };
  if (/password/i.test(message)) return { field: "password", message };
  return { message: message || "Something went wrong. Try again." };
}

/** Why the coach's question to Wolu got no answer. */
export function whyNot({ status, message }: Partial<Trouble>): string {
  if (status === 0) return "Can't reach Wolu. Check your connection.";
  if (status === 401) return "You're signed out of Wolu.";
  // Free has no allowance for this, so it is always at its limit.
  if (status === 429 && /usage limit/i.test(message ?? "")) return "Your Wolu plan has nothing left for this.";
  if (status === 429) return "That was a lot at once. Wait a minute, then try again.";
  if (/^The (computer this model runs|connection to the computer)/.test(message ?? "")) return "The computer with that model isn't answering. Turn it on, or pick another model in Settings.";
  return "Wolu couldn't answer. Try again.";
}
