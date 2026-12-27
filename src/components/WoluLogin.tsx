// Wolu's own login screen, inside Peak: the phone app's (UnifiedApp/apps/mobile/src/pages/AuthPage.vue), same steps, words
// and looks. Its colours and type are Wolu's, not Peak's, so they stay in wolu-login.css. Change one when the other changes.

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { encode } from "uqr";
import { FullScreenOverlay, GhostButton, useEscape } from "./ui";
import { Icon } from "./Icon";
import { Z_INDEX } from "../constants/ui";
import { goesTo } from "../screens/coachModels";
import { usePeak } from "../store";
import { C } from "../theme";
import { said, unconfirmed, type Said, type Trouble, type Who, type Wolu } from "../wolu";
import "./wolu-login.css";

export const WoluMark = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="50 62 1454 1454" fill="currentColor" aria-hidden="true">
    <path d="M523.0 1190.1C562.3 1183.1 596.5 1165.9 624.2 1139.2C644.3 1119.9 658.3 1098.5 669.5 1070.0C690.3 1017.0 721.4 986.5 758.2 983.2C775.7 981.6 788.4 984.1 805.5 992.5C826.8 1003.1 847.9 1024.0 869.3 1056.0C879.7 1071.6 900.4 1099.1 910.7 1111.1C948.2 1154.8 988.3 1180.9 1030.5 1188.9C1068.7 1196.3 1114.5 1192.8 1155.0 1179.4C1170.2 1174.4 1194.6 1162.7 1206.3 1154.9C1244.2 1129.5 1270.4 1086.8 1280.0 1034.7C1283.7 1014.3 1285.0 1000.0 1285.0 978.5C1285.0 912.4 1303.5 855.5 1337.4 816.8C1347.4 805.4 1359.4 794.2 1378.3 778.8C1398.5 762.2 1419.0 743.3 1429.2 731.6C1466.3 689.2 1488.4 646.2 1497.7 598.1C1500.0 586.3 1500.3 581.9 1500.4 565.0C1500.4 539.4 1497.6 523.5 1489.1 501.8C1475.0 465.9 1448.4 434.6 1411.0 410.0C1393.0 398.2 1376.0 390.7 1357.0 386.3C1347.0 384.0 1343.3 383.7 1328.5 383.6C1309.6 383.6 1301.6 385.0 1286.4 391.0C1246.5 406.8 1211.2 445.9 1186.5 501.5C1180.6 514.8 1168.1 551.3 1165.4 563.0C1152.2 620.2 1144.3 644.1 1130.7 668.3C1112.4 700.7 1090.6 716.2 1063.0 716.3C1041.5 716.4 1020.3 703.4 1001.6 678.5C984.3 655.7 972.9 629.8 956.7 577.0C944.0 535.8 937.6 519.6 926.0 498.7C901.7 454.8 862.7 425.1 817.0 415.6C765.6 404.8 707.7 421.3 669.1 457.6C648.7 476.8 637.0 492.7 623.4 519.5C610.3 545.5 600.9 573.1 593.0 608.5C576.6 682.5 558.1 714.0 525.0 724.4C520.9 725.7 514.8 727.1 511.5 727.5C498.9 728.9 480.3 724.7 468.2 717.8C460.2 713.3 448.5 701.0 442.6 691.0C432.3 673.5 429.8 666.0 412.9 599.0C395.6 530.9 387.2 507.1 370.0 477.6C354.5 451.2 332.3 425.9 311.0 410.7C300.0 402.9 276.7 391.1 266.4 388.1C247.1 382.5 223.5 381.7 203.4 386.1C158.3 395.8 105.9 436.2 81.7 479.8C56.6 525.0 52.7 571.3 69.4 625.5C77.0 650.2 87.1 671.3 102.3 694.2C119.9 720.8 135.0 737.8 162.6 762.0C181.8 778.9 204.6 800.7 214.2 811.5C243.0 843.6 259.6 882.7 266.6 934.5C275.8 1003.7 286.7 1046.6 302.7 1077.0C324.3 1117.7 350.4 1145.8 386.0 1166.2C400.6 1174.6 426.0 1184.0 444.5 1187.9C469.6 1193.3 500.4 1194.1 523.0 1190.1Z" />
  </svg>
);

const EYE = "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z";

const GLOBE = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z";
const CODE = "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2h-2z";
const Line = ({ d }: { d: string }) => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** On white whatever the theme, so a phone's camera can read it. */
function Qr({ url }: { url: string }) {
  const { size, d } = useMemo(() => {
    const { size, data } = encode(url, { border: 0 });
    return { size, d: data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : []))).join("") };
  }, [url]);
  return <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="Sign-in QR code"><path d={d} fill="#000" /></svg>;
}

export function WoluLogin({ wolu, onDone, onClose }: { wolu: Wolu; onDone: (who: Who) => void; onClose: () => void }) {
  const [step, setStep] = useState<"email" | "password" | "sent" | "browser" | "qr">("email");
  const [code, setCode] = useState<string | null>(); // the address to draw; null once it's scanned
  const [isNew, setNew] = useState(false);
  const [form, setForm] = useState({ first: "", last: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Said | null>(null);
  const [resent, setResent] = useState(false);
  const [shown, setShown] = useState(false);
  const email = useRef<HTMLInputElement>(null), password = useRef<HTMLInputElement>(null), first = useRef<HTMLInputElement>(null);
  const open = useRef(true);              // an answer that comes after Close still signs in, but moves nothing here
  const waits = useRef(0);                // the browser and the code answer when the person gets to it, maybe after they've moved on
  const leave = () => { waits.current++; void wolu.stop(); };
  useEffect(() => { open.current = true; return () => { open.current = false; leave(); }; }, []);
  useEscape(() => {});                    // as on any page: a key doesn't throw away what's typed

  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => { setForm({ ...form, [name]: e.target.value }); if (error?.field) setError(null); },
  });
  const toEmail = () => { setStep("email"); setError(null); if (elsewhere) leave(); else email.current?.focus(); }; // the keyboard would cover the other ways in
  // The password field is already there, only hidden, so focusing it inside the tap keeps the keyboard up.
  const toPassword = (asNew = isNew) => { setStep("password"); setNew(asNew); setError(null); if (!asNew) password.current?.focus(); };
  useEffect(() => { if (step === "password" && isNew) first.current?.focus(); }, [step, isNew]);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try { await work(); } catch (e) {
      const t = e as Trouble;
      if (unconfirmed(t)) toSent();
      else {
        const s = said(t);
        setError(s);
        if (s.field === "password") password.current?.select(); // typing again replaces it
      }
    }
    if (open.current) setBusy(false);
  };
  const toSent = () => { setStep("sent"); setResent(false); password.current?.blur(); }; // nothing left to type
  const enter = () => run(async () => {
    const mail = form.email.trim();
    const who = await (isNew ? wolu.signUp(form.first.trim(), form.last.trim(), mail, form.password) : wolu.logIn(mail, form.password));
    if (who) onDone(who);
    else toSent();
  });
  const resend = () => run(async () => { await wolu.resend(form.email.trim()); setResent(true); });
  const wait = (how: "browser" | "qr") => {
    const mine = ++waits.current, here = () => open.current && mine === waits.current;
    setStep(how); setError(null); setCode(undefined);
    (how === "browser" ? wolu.browser() : wolu.qr((url) => { if (here()) setCode(url); })).then(
      (who) => { if (who) onDone(who); else if (here()) toEmail(); },
      (e: Trouble) => { if (here()) setError(said(e)); },
    );
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (step === "email") toPassword(); else if (step === "password") void enter(); };

  const typing = step === "password", elsewhere = step === "browser" || step === "qr", hidden = (yes: boolean) => ({ "aria-hidden": yes, tabIndex: yes ? -1 : 0 });
  const title = elsewhere && error ? "Not signed in" : step === "sent" ? "Check your inbox" : step === "browser" ? "Continue in your browser" : step === "qr" ? (code === null ? "Check the Wolu app" : "Scan this code") : !typing ? "Welcome to Wolu" : isNew ? "Create your account" : "Enter your password";
  return (
    <FullScreenOverlay z={Z_INDEX.page} background="#0d0d0d">
      <form className="wl" onSubmit={submit} aria-label="Log in with Wolu">
        <div className="wl-top">
          {step === "email" ? <WoluMark size={36} /> : <button type="button" className="wl-icon wl-back" aria-label="Back" onClick={toEmail}><Icon name="back" size={26} /></button>}
          <button type="button" className="wl-icon wl-close" aria-label="Close" onClick={onClose}><Icon name="close" size={24} /></button>
        </div>

        <h1>{title}<span>.</span></h1>
        <p className="wl-sub">
          {elsewhere && error ? <span role="alert">{error.message}</span>
            : step === "sent" ? <>We sent a link to {form.email}.</>
            : step === "browser" ? "Sign in there, then come back."
            : step === "qr" ? (code === null ? "Approve the sign-in there." : "In the Wolu app on a phone that's signed in, open Settings and tap the code at the top.")
            : typing ? <>{form.email} ·<button type="button" className="wl-link" onClick={toEmail}>Change</button></>
            : "Sign in or create an account."}
        </p>
        {error?.field === "email" && !elsewhere && (
          <p className="wl-help" role="alert">{error.message}{error.action === "signin" && <button type="button" className="wl-link" onClick={() => toPassword(false)}>Sign in instead</button>}</p>
        )}

        {/* Both stay on the page, one hidden, so the iPhone can fill in the pair and save it. */}
        <input ref={email} className={`wl-field ${step === "email" ? "" : "wl-hidden"}`} {...hidden(step !== "email")} {...field("email")} type="email" name="email" required placeholder="Email" aria-label="Email" autoComplete="username" autoCapitalize="none" />
        {typing && isNew && (
          <div className="wl-names">
            <input ref={first} className="wl-field" {...field("first")} name="given-name" autoComplete="given-name" required placeholder="First name" aria-label="First name" />
            <input className="wl-field" {...field("last")} name="family-name" autoComplete="family-name" required placeholder="Last name" aria-label="Last name" />
          </div>
        )}
        <div className={`wl-field wl-password ${typing ? "" : "wl-hidden"} ${error?.field === "password" ? "wl-bad" : ""}`} aria-hidden={!typing}>
          <input ref={password} {...field("password")} tabIndex={typing ? 0 : -1} type={shown ? "text" : "password"} name="password" required={typing} placeholder="Password" aria-label="Password" aria-invalid={error?.field === "password"} autoComplete={isNew ? "new-password" : "current-password"} autoCapitalize="none" autoCorrect="off" />
          <button type="button" className="wl-icon" tabIndex={typing ? 0 : -1} aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>
            <Line d={EYE} />
          </button>
        </div>
        {error?.field === "password" && !elsewhere && <p className="wl-help" role="alert">{error.message}</p>}

        {step === "qr" && !error && <div className="wl-qr">{code ? <Qr url={code} /> : <span className="wl-spin" />}</div>}
        {elsewhere
          ? (error || step === "browser") && <button type="button" className="wl-btn wl-quiet wl-again" onClick={() => wait(step)}>{step === "qr" ? "Show a new code" : error ? "Try again" : "Open it again"}</button>
          : step === "sent"
          ? <button type="button" className="wl-btn wl-quiet" disabled={busy || resent} onClick={() => void resend()}>{busy ? "Sending…" : resent ? "Sent" : "Resend link"}</button>
          : <button type="submit" className="wl-btn" disabled={busy} aria-label={busy ? "Signing in" : undefined}>{busy ? <span className="wl-spin" /> : !typing ? "Continue" : isNew ? "Create account" : "Sign in"}</button>}
        {step === "email" && <>
          <div className="wl-or">or</div>
          <button type="button" className="wl-btn wl-quiet" onClick={() => wait("browser")}><Line d={GLOBE} />Sign in with browser</button>
          <button type="button" className="wl-btn wl-quiet" onClick={() => wait("qr")}><Line d={CODE} />Sign in with QR code</button>
        </>}
        {error && !elsewhere && !error.field && (
          <p className="wl-help wl-note" role="alert">{error.message}{error.action === "retry" && <button type="button" className="wl-link" onClick={() => void (step === "sent" ? resend() : enter())}>Retry</button>}</p>
        )}

        <div className="wl-grow" />
        {step === "sent" && <p className="wl-foot">Confirmed?<button type="button" className="wl-link" onClick={() => toPassword(false)}>Sign in</button></p>}
        {typing && <p className="wl-foot">{isNew ? "Have an account?" : "New to Wolu?"}<button type="button" className="wl-link" onClick={() => toPassword(!isNew)}>{isNew ? "Sign in" : "Create an account"}</button></p>}
      </form>
    </FullScreenOverlay>
  );
}

/** Who's signed in to Wolu; undefined until the keychain has answered. */
export function useWho() {
  const { wolu, settingsOpen } = usePeak(), [who, setWho] = useState<Who | null>();
  useEffect(() => {
    let here = true;
    wolu?.account().catch(() => null).then((w) => { if (here) setWho(w); });
    return () => { here = false; };
  }, [wolu, settingsOpen]);
  return [who, setWho] as const;
}

/** Turns Wolu on. It says what's sent before anything is, and to whom: this is health data, and Apple asks for the same. */
export function Offer({ who, lead, onYes }: { who: Who | null; lead: string; onYes: (who: Who) => void }) {
  const { wolu, data } = usePeak(), [open, setOpen] = useState(false);
  return (
    <div style={{ flexShrink: 0, marginTop: 24 }}>
      <GhostButton onClick={() => (who ? onYes(who) : setOpen(true))} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width: "100%", height: 48, fontSize: 16 }}>
        <WoluMark size={20} />{who ? "Use Wolu" : "Log in with Wolu"}
      </GhostButton>
      <p style={{ fontSize: 14, lineHeight: "20px", margin: "10px 8px 0", color: C.inkDust }}>{lead} Your photos of food, and what you ask the coach with your log (body, workouts, food, goals), go through Wolu to {goesTo(data.settings.coachModel)}.</p>
      {open && <WoluLogin wolu={wolu!} onClose={() => setOpen(false)} onDone={(w) => { setOpen(false); onYes(w); }} />}
    </div>
  );
}
