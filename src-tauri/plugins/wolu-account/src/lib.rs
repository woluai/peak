//! "Log in with Wolu", with the email and password typed into Peak's copy of Wolu's screen. They go straight to Wolu, which
//! answers with a full session. That is swapped at once for a token issued to Peak (OAuth with PKCE, uni-sdk/PROTOCOL.md) and
//! ended, so what Peak keeps can't make keys or change the plan. The token lives in the system keychain and never reaches the
//! page: Wolu's have no scopes, so a stolen one could do more than Peak does (docs/SOCIAL.md §2).
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{
    async_runtime::Mutex,
    plugin::{Builder, TauriPlugin},
    Manager, Runtime, State,
};

/// To try it against a Wolu on this computer: `npm run tauri dev -- -- --config 'env.PEAK_WOLU="http://localhost:9000"'`
/// (for the iPhone, `npm run tauri -- ios build -- --config …`: Xcode drops variables set in the shell).
const WOLU: &str = match option_env!("PEAK_WOLU") {
    Some(url) => url,
    None => "https://wolu.ai",
};
const CLIENT: &str = "peak";
/// Registered for Peak, and part of the exchange. Nothing is ever sent there.
const REDIRECT: &str = "com.greedyafinc.peak:/callback";

type Answer<T> = Result<T, &'static str>;

/// Why an email and password didn't work: Wolu's status (0 when it wasn't reached) and what it said.
#[derive(Debug, Serialize)]
struct Trouble {
    status: u16,
    message: String,
}
impl From<reqwest::Error> for Trouble {
    fn from(_: reqwest::Error) -> Self {
        Trouble { status: 0, message: String::new() }
    }
}
impl From<&str> for Trouble {
    fn from(_: &str) -> Self {
        Trouble { status: 500, message: String::new() }
    }
}

#[derive(Clone, Default, PartialEq, Serialize, Deserialize)]
struct Who {
    email: Option<String>,
    name: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct Tokens {
    access_token: String,
    refresh_token: String,
    /// Unix seconds.
    expires_at: u64,
}

#[derive(Serialize, Deserialize)]
struct Saved {
    tokens: Tokens,
    who: Who,
}

// ── The keychain ─────────────────────────────────────────────────────────────

fn drawer() -> Answer<keyring::Entry> {
    keyring::Entry::new("com.greedyafinc.peak.wolu", "account").map_err(|_| "failed")
}
fn read() -> Answer<Option<Saved>> {
    match drawer()?.get_password() {
        Ok(text) => Ok(serde_json::from_str(&text).ok()),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(_) => Err("failed"),
    }
}
fn write(saved: &Saved) -> Answer<()> {
    let text = serde_json::to_string(saved).map_err(|_| "failed")?;
    drawer()?.set_password(&text).map_err(|_| "failed")
}
fn forget() -> Answer<()> {
    match drawer()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(_) => Err("failed"),
    }
}

// ── Wolu ─────────────────────────────────────────────────────────────────────

/// Only a clear no from Wolu ends a sign-in. No connection, a server error or a café's login page says nothing about it.
enum No {
    Refused,
    Unreachable,
}

struct Wolu {
    http: reqwest::Client,
    /// A refresh token works once, and using it twice signs the person out, so one thing at a time.
    turn: Mutex<()>,
}

impl Wolu {
    async fn tokens(&self, ask: Value) -> Result<Tokens, No> {
        let answer = self.http.post(format!("{WOLU}/api/oauth/token")).json(&ask).send().await.map_err(|_| No::Unreachable)?;
        if answer.status().is_success() {
            return answer.json().await.map_err(|_| No::Unreachable);
        }
        let why: Value = answer.json().await.map_err(|_| No::Unreachable)?;
        Err(if why["error"] == "invalid_grant" { No::Refused } else { No::Unreachable })
    }

    async fn who(&self, tokens: &Tokens) -> Result<Who, No> {
        let answer = self.http.get(format!("{WOLU}/api/v1/me")).bearer_auth(&tokens.access_token).send().await.map_err(|_| No::Unreachable)?;
        if answer.status() == reqwest::StatusCode::UNAUTHORIZED {
            return Err(No::Refused);
        }
        let me: Value = answer.error_for_status().map_err(|_| No::Unreachable)?.json().await.map_err(|_| No::Unreachable)?;
        let text = |key: &str| me["user"][key].as_str().map(str::to_owned);
        if text("id").is_none() {
            return Err(No::Unreachable);
        }
        Ok(Who { email: text("email"), name: text("display_name") })
    }

    /// Asks one of Wolu's account routes.
    async fn ask(&self, route: &str, session: Option<&str>, body: Value) -> Result<reqwest::Response, Trouble> {
        let mut ask = self.http.post(format!("{WOLU}/api/auth/{route}")).json(&body);
        if let Some(session) = session {
            ask = ask.bearer_auth(session);
        }
        let answer = ask.send().await?;
        if answer.status().is_success() {
            return Ok(answer);
        }
        let status = answer.status().as_u16();
        let why: Value = answer.json().await.unwrap_or_default();
        Err(Trouble { status, message: why["message"].as_str().unwrap_or_default().to_owned() })
    }

    /// Logs in or signs up. No one yet when Wolu wants the email confirmed first.
    async fn enter(&self, route: &str, form: Value) -> Result<Option<Who>, Trouble> {
        let answer = self.ask(route, None, form).await?;
        let Some(session) = session_in(answer.headers()) else {
            let body: Value = answer.json().await?;
            return if body["pendingConfirmation"] == true { Ok(None) } else { Err("no session".into()) };
        };
        let swapped = self.swap(&session).await;
        let _ = self.ask("logout", Some(&session), json!({})).await;
        let tokens = swapped?;
        // Signed in either way; a name that didn't load comes with the next check.
        let who = self.who(&tokens).await.unwrap_or_default();
        let saved = Saved { tokens, who };
        let _turn = self.turn.lock().await;
        write(&saved)?;
        Ok(Some(saved.who))
    }

    /// A token of Peak's own, for a full session.
    async fn swap(&self, session: &str) -> Result<Tokens, Trouble> {
        let verifier = random()?;
        let ask = json!({ "client_id": CLIENT, "redirect_uri": REDIRECT, "code_challenge": challenge(&verifier), "code_challenge_method": "S256" });
        let answer: Value = self.ask("authorize", Some(session), ask).await?.json().await?;
        let ask = json!({ "grant_type": "authorization_code", "code": answer["code"], "code_verifier": verifier, "client_id": CLIENT, "redirect_uri": REDIRECT });
        self.tokens(ask).await.map_err(|_| "no token".into())
    }
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |t| t.as_secs())
}

/// 256 random bits, as text a web address can carry.
fn random() -> Answer<String> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| "failed")?;
    Ok(URL_SAFE_NO_PAD.encode(bytes))
}
fn challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier))
}

/// Wolu hands the session over as a cookie, as it does to a browser.
fn session_in(headers: &reqwest::header::HeaderMap) -> Option<String> {
    let cookies = headers.get_all("set-cookie").iter().filter_map(|c| c.to_str().ok());
    let value = cookies.filter_map(|c| c.strip_prefix("access_token=")).next()?.split(';').next()?;
    (!value.is_empty()).then(|| value.to_owned())
}

// ── What the page can ask ────────────────────────────────────────────────────

/// Who's signed in, as last known. Needs no connection.
#[tauri::command]
async fn account() -> Answer<Option<Who>> {
    Ok(read()?.map(|saved| saved.who))
}

/// The same, after asking Wolu: they may have changed their name, or taken Peak's access away.
#[tauri::command]
async fn check(wolu: State<'_, Wolu>) -> Answer<Option<Who>> {
    let _turn = wolu.turn.lock().await;
    let Some(mut saved) = read()? else { return Ok(None) };
    let mut renew = saved.tokens.expires_at < now() + 60;
    loop {
        if renew {
            let ask = json!({ "grant_type": "refresh_token", "refresh_token": saved.tokens.refresh_token, "client_id": CLIENT });
            match wolu.tokens(ask).await {
                Ok(tokens) => {
                    saved.tokens = tokens;
                    write(&saved)?; // before anything else: the old one is spent
                }
                Err(No::Refused) => {
                    forget()?;
                    return Ok(None);
                }
                Err(No::Unreachable) => return Ok(Some(saved.who)),
            }
        }
        match wolu.who(&saved.tokens).await {
            Ok(who) => {
                if who != saved.who {
                    saved.who = who;
                    write(&saved)?;
                }
                return Ok(Some(saved.who));
            }
            // Ended early, or taken away. Renewing says which.
            Err(No::Refused) if !renew => renew = true,
            Err(_) => return Ok(Some(saved.who)),
        }
    }
}

#[tauri::command]
async fn log_in(wolu: State<'_, Wolu>, email: String, password: String) -> Result<Option<Who>, Trouble> {
    wolu.enter("login", json!({ "email": email, "password": password })).await
}

#[tauri::command]
async fn sign_up(wolu: State<'_, Wolu>, first: String, last: String, email: String, password: String) -> Result<Option<Who>, Trouble> {
    wolu.enter("signup", json!({ "first_name": first, "last_name": last, "email": email, "password": password })).await
}

/// Another email to confirm the address with.
#[tauri::command]
async fn resend(wolu: State<'_, Wolu>, email: String) -> Result<(), Trouble> {
    wolu.ask("resend", None, json!({ "email": email })).await.map(|_| ())
}

/// Off this device first, so it works without a connection. Wolu is then told to end it.
#[tauri::command]
async fn sign_out(wolu: State<'_, Wolu>) -> Answer<()> {
    let _turn = wolu.turn.lock().await;
    let saved = read()?;
    forget()?;
    if let Some(saved) = saved {
        let ask = json!({ "token": saved.tokens.refresh_token, "client_id": CLIENT });
        let _ = wolu.http.post(format!("{WOLU}/api/oauth/revoke")).json(&ask).send().await;
    }
    Ok(())
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::<R>::new("wolu-account")
        .invoke_handler(tauri::generate_handler![account, check, log_in, sign_up, resend, sign_out])
        .setup(|app, _api| {
            app.manage(Wolu { http: reqwest::Client::builder().timeout(Duration::from_secs(15)).build()?, turn: Mutex::new(()) });
            Ok(())
        })
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn challenge_is_the_one_in_the_standard() {
        assert_eq!(challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"); // RFC 7636, appendix B
    }

    #[test]
    fn the_session_is_read_from_its_own_cookie() {
        let read = |cookies: &[&str]| {
            let mut headers = reqwest::header::HeaderMap::new();
            cookies.iter().for_each(|c| { headers.append("set-cookie", c.parse().unwrap()); });
            session_in(&headers)
        };
        assert_eq!(read(&["refresh_token=r; Path=/", "access_token=a.b-c_d; Max-Age=3600; HttpOnly"]), Some("a.b-c_d".into()));
        assert_eq!(read(&["refresh_token=r; Path=/", "not_access_token=x"]), None);
        assert_eq!(read(&["access_token=; Max-Age=0"]), None);
        assert_eq!(read(&[]), None);
    }
}
