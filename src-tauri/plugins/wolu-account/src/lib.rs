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
    ipc::Channel,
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
const SIGNED_OUT: Trouble = Trouble { status: 401, message: String::new() };

#[derive(Clone, Default, PartialEq, Serialize, Deserialize)]
struct Who {
    email: Option<String>,
    name: Option<String>,
}

/// What the plan allows this period and how much of it is gone, across every Wolu app. In dollars, as Wolu shows it.
#[derive(Debug, PartialEq, Serialize)]
struct Usage {
    plan: String,
    used: f64,
    limit: f64,
    /// Nothing to reset until something has been used.
    resets: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct Tokens {
    access_token: String,
    refresh_token: String,
    /// Unix seconds.
    expires_at: u64,
}
impl Tokens {
    fn ending(&self) -> bool {
        self.expires_at < now() + 60
    }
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

impl From<No> for Trouble {
    fn from(no: No) -> Self {
        match no {
            No::Refused => SIGNED_OUT,
            No::Unreachable => Trouble { status: 0, message: String::new() },
        }
    }
}

/// A model as the page picked it.
#[derive(Deserialize)]
struct Model {
    id: String,
    /// Whether it can be told to think little. Wolu turns the question down where it can't.
    low: bool,
    most: u32,
}

/// The answer, or why there's none.
async fn heard(answer: reqwest::Response) -> Result<reqwest::Response, Trouble> {
    if answer.status().is_success() {
        return Ok(answer);
    }
    let status = answer.status().as_u16();
    let why: Value = answer.json().await.unwrap_or_default();
    Err(Trouble { status, message: why["message"].as_str().unwrap_or_default().to_owned() })
}

/// Among the account's computers that are on (unified-api GET /relay/hosts), the id the gateway knows its Qwen4 by.
fn qwen_in(hosts: &Value) -> Option<String> {
    let list = |v: &Value| v.as_array().cloned().unwrap_or_default();
    list(hosts).iter().find_map(|host| {
        list(&host["capabilities"]["adapters"]).iter().find_map(|app| {
            let shares = app["ready"] == true && list(&app["capabilities"]).iter().any(|c| c == "infer");
            let models = if shares { list(&app["models"]["models"]) } else { vec![] };
            let model = models.iter().filter_map(|m| m["id"].as_str()).find(|id| id.to_lowercase().contains("qwen4"))?;
            Some(format!("host/{}/{}/{model}", host["deviceId"].as_str()?, app["appId"].as_str()?))
        })
    })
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

    /// Trades the sign-in for its next one. Refused means it's over, and it's gone from here too. Only while holding `turn`.
    async fn renew(&self, saved: &mut Saved) -> Result<(), No> {
        let ask = json!({ "grant_type": "refresh_token", "refresh_token": saved.tokens.refresh_token, "client_id": CLIENT });
        match self.tokens(ask).await {
            Ok(tokens) => {
                saved.tokens = tokens;
                write(saved).map_err(|_| No::Unreachable) // before anything else: the old one is spent
            }
            Err(No::Refused) => {
                let _ = forget();
                Err(No::Refused)
            }
            Err(no) => Err(no),
        }
    }

    /// A token to use now: renewed when it's about to end, or when it's the one Wolu just refused.
    async fn token(&self, refused: Option<&str>) -> Result<String, Trouble> {
        let _turn = self.turn.lock().await;
        let Some(mut saved) = read()? else { return Err(SIGNED_OUT) };
        if saved.tokens.ending() || refused == Some(saved.tokens.access_token.as_str()) {
            self.renew(&mut saved).await?;
        }
        Ok(saved.tokens.access_token)
    }

    /// The person's computers that are on, and what they share.
    async fn hosts(&self, token: &str) -> Result<Value, Trouble> {
        let ask = self.http.get(format!("{WOLU}/api/v1/relay/hosts")).bearer_auth(token).timeout(Duration::from_secs(5));
        Ok(heard(ask.send().await?).await?.json().await?)
    }

    /// A token that works, and those computers. None of them when they can't be read, which is no reason to stop.
    async fn ready(&self) -> Result<(String, Value), Trouble> {
        let mut token = self.token(None).await?;
        let mut hosts = self.hosts(&token).await;
        // Ended early, or taken away. Renewing says which.
        if matches!(hosts, Err(Trouble { status: 401, .. })) {
            token = self.token(Some(&token)).await?;
            hosts = self.hosts(&token).await;
        }
        Ok((token, hosts.unwrap_or_else(|_| json!([]))))
    }

    /// Puts a chat to a model. The words go to `said`, and through `on_text` as they're written.
    async fn chat(&self, token: &str, model: &Model, messages: &Value, said: &mut String, on_text: &Channel<String>) -> Result<(), Trouble> {
        // Thinking counts towards the most it may write, so a tight limit can leave no answer at all.
        let mut body = json!({ "model": model.id, "messages": messages, "stream": true, "max_tokens": model.most });
        if model.low {
            body["reasoning_effort"] = json!("low");
        }
        let ask = self.http.post(format!("{WOLU}/api/v1/chat/completions")).bearer_auth(token);
        // Wolu counts what it cost and keeps none of what was said.
        let mut answer = heard(ask.header("x-wolu-retain", "none").timeout(Duration::from_secs(120)).json(&body).send().await?).await?;
        let mut held = Vec::new();
        while let Some(bytes) = answer.chunk().await? {
            held.extend_from_slice(&bytes);
            while let Some(end) = held.iter().position(|b| *b == b'\n') {
                let line: Vec<u8> = held.drain(..=end).collect();
                match line_in(&line) {
                    Line::Words(words) => {
                        said.push_str(&words);
                        let _ = on_text.send(words);
                    }
                    Line::End => return Ok(()),
                    Line::Failed(message) => return Err(Trouble { status: 500, message }),
                    Line::Nothing => {}
                }
            }
        }
        Err("cut off".into())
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

    async fn usage(&self, tokens: &Tokens) -> Option<Usage> {
        let ask = self.http.get(format!("{WOLU}/api/v1/usage?scope=account")).bearer_auth(&tokens.access_token);
        usage_in(&ask.send().await.ok()?.error_for_status().ok()?.json().await.ok()?)
    }

    /// Asks one of Wolu's account routes.
    async fn ask(&self, route: &str, session: Option<&str>, body: Value) -> Result<reqwest::Response, Trouble> {
        let mut ask = self.http.post(format!("{WOLU}/api/auth/{route}")).json(&body);
        if let Some(session) = session {
            ask = ask.bearer_auth(session);
        }
        heard(ask.send().await?).await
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

fn usage_in(answer: &Value) -> Option<Usage> {
    let (plan, period) = (&answer["plan"], &answer["period"]);
    let resets = period["resets_at"].as_str().filter(|_| period["started_at"].is_string());
    Some(Usage { plan: plan["name"].as_str()?.to_owned(), used: period["cost"].as_f64()?, limit: plan["limit"].as_f64()?, resets: resets.map(str::to_owned) })
}

/// Wolu hands the session over as a cookie, as it does to a browser.
fn session_in(headers: &reqwest::header::HeaderMap) -> Option<String> {
    let cookies = headers.get_all("set-cookie").iter().filter_map(|c| c.to_str().ok());
    let value = cookies.filter_map(|c| c.strip_prefix("access_token=")).next()?.split(';').next()?;
    (!value.is_empty()).then(|| value.to_owned())
}

enum Line {
    Words(String),
    End,
    Failed(String),
    Nothing,
}

/// One line of a streamed answer, in the form OpenAI's chat API made common.
fn line_in(line: &[u8]) -> Line {
    let Some(data) = line.trim_ascii().strip_prefix(b"data:").map(|d| d.trim_ascii()) else { return Line::Nothing };
    if data == b"[DONE]" {
        return Line::End;
    }
    let Ok(piece) = serde_json::from_slice::<Value>(data) else { return Line::Nothing };
    if !piece["error"].is_null() {
        return Line::Failed(piece["error"]["message"].as_str().unwrap_or_default().to_owned());
    }
    match piece["choices"][0]["delta"]["content"].as_str() {
        Some(words) if !words.is_empty() => Line::Words(words.to_owned()),
        _ => Line::Nothing,
    }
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
    let mut renew = saved.tokens.ending();
    loop {
        if renew {
            match wolu.renew(&mut saved).await {
                Ok(()) => {}
                Err(No::Refused) => return Ok(None),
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

/// The plan and what's left of it. Ask after `check`, which renews the sign-in; nothing when it can't be read.
#[tauri::command]
async fn usage(wolu: State<'_, Wolu>) -> Answer<Option<Usage>> {
    let _turn = wolu.turn.lock().await;
    Ok(match read()? {
        Some(saved) => wolu.usage(&saved.tokens).await,
        None => None,
    })
}

/// What the coach could use: Wolu's whole catalog, and the person's computers that are on.
#[tauri::command]
async fn models(wolu: State<'_, Wolu>) -> Result<Value, Trouble> {
    let catalog = async { Ok::<Value, Trouble>(heard(wolu.http.get(format!("{WOLU}/api/v1/models")).send().await?).await?.json().await?) };
    let mut catalog = catalog.await?;
    let (_, hosts) = wolu.ready().await?;
    Ok(json!({ "models": catalog["data"].take(), "hosts": hosts }))
}

/// Puts a chat to `model`, for whoever is signed in. When it's only the `fallback`, Qwen4 on their own computer goes first
/// if it's on, which costs nothing. The whole answer comes back at the end; until then it arrives in pieces.
#[tauri::command]
async fn ask(wolu: State<'_, Wolu>, model: Model, fallback: bool, messages: Value, on_text: Channel<String>) -> Result<String, Trouble> {
    let (token, hosts) = wolu.ready().await?;
    let mut said = String::new();
    if let Some(id) = qwen_in(&hosts).filter(|_| fallback) {
        let own = Model { id, low: true, most: 8000 };
        let end = wolu.chat(&token, &own, &messages, &mut said, &on_text).await;
        // It may be asleep, full, or unable to read what's attached. Once it has started, its answer stands.
        if !said.trim().is_empty() {
            return end.map(|_| said);
        }
        said.clear();
    }
    wolu.chat(&token, &model, &messages, &mut said, &on_text).await.map(|_| said)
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
        .invoke_handler(tauri::generate_handler![account, check, usage, models, ask, log_in, sign_up, resend, sign_out])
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
    fn qwen_is_found_on_a_computer_that_shares_it() {
        let host = |ready: bool, can: &str, model: &str| json!([
            { "deviceId": "mac", "capabilities": { "adapters": [{ "appId": "codex", "ready": true, "capabilities": ["steer"] }] } },
            { "deviceId": "spark", "capabilities": { "adapters": [{ "appId": "inference", "ready": ready, "capabilities": [can],
                "models": { "models": [{ "id": "local:x~sNano", "default": true }, { "id": model }] } }] } },
        ]);
        assert_eq!(qwen_in(&host(true, "infer", "local:unsloth~sQwen4-35B-A3B-GGUF:Q8_0")), Some("host/spark/inference/local:unsloth~sQwen4-35B-A3B-GGUF:Q8_0".into()));
        assert_eq!(qwen_in(&host(false, "infer", "local:Qwen4")), None);
        assert_eq!(qwen_in(&host(true, "steer", "local:Qwen4")), None);
        assert_eq!(qwen_in(&host(true, "infer", "local:other")), None);
        assert_eq!(qwen_in(&json!([])), None);
    }

    #[test]
    fn challenge_is_the_one_in_the_standard() {
        assert_eq!(challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"); // RFC 7636, appendix B
    }

    #[test]
    fn usage_is_the_plan_and_the_period() {
        let answer = |started: Value| json!({ "plan": { "name": "Pro", "limit": 10 }, "period": { "cost": 3.7, "started_at": started, "resets_at": "2027-01-20T00:00:00.000Z" } });
        let usage = |resets: Option<&str>| Some(Usage { plan: "Pro".into(), used: 3.7, limit: 10.0, resets: resets.map(str::to_owned) });
        assert_eq!(usage_in(&answer(json!("2026-12-20T00:00:00.000Z"))), usage(Some("2027-01-20T00:00:00.000Z")));
        assert_eq!(usage_in(&answer(Value::Null)), usage(None));
        assert_eq!(usage_in(&json!({ "error": "x" })), None);
    }

    #[test]
    fn an_answer_is_read_line_by_line() {
        let read = |line: &str| match line_in(line.as_bytes()) {
            Line::Words(words) => words,
            Line::End => "<end>".into(),
            Line::Failed(why) => format!("<{why}>"),
            Line::Nothing => String::new(),
        };
        assert_eq!(read("data: {\"choices\":[{\"delta\":{\"content\":\"80 kg — go\"}}]}\r\n"), "80 kg — go");
        assert_eq!(read("data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"hm\"}}]}\n"), "");
        assert_eq!(read("data: {\"choices\":[],\"usage\":{}}\n"), "");
        assert_eq!(read("data: {\"error\":{\"message\":\"x\"}}\n"), "<x>");
        assert_eq!(read("data: [DONE]\n"), "<end>");
        assert_eq!(read(": still here\n"), "");
        assert_eq!(read("\n"), "");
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
