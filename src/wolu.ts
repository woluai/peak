// Log in with Wolu. All of it happens in the app's native half (src-tauri/plugins/wolu-account): the page hands over what
// was typed, and is told who's signed in. Nothing about training is sent, and Peak works the same without it.

import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "./storage";

export type Who = { email: string | null; name: string | null };
export type Wolu = {
  /** Who's signed in, as last known. */
  account: () => Promise<Who | null>;
  /** The same, after asking Wolu. */
  check: () => Promise<Who | null>;
  /** These three reject with a Trouble. No one comes back when Wolu wants the email confirmed first. */
  logIn: (email: string, password: string) => Promise<Who | null>;
  signUp: (first: string, last: string, email: string, password: string) => Promise<Who | null>;
  resend: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const call = <T>(command: string, args?: Record<string, string>) => invoke<T>(`plugin:wolu-account|${command}`, args);

/** Null in a browser and on Android, where there's no keychain to keep it in. */
export const wolu: Wolu | null = isTauri() && !/Android/.test(navigator.userAgent)
  ? {
      account: () => call("account"),
      check: () => call("check"),
      logIn: (email, password) => call("log_in", { email, password }),
      signUp: (first, last, email, password) => call("sign_up", { first, last, email, password }),
      resend: (email) => call("resend", { email }),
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
