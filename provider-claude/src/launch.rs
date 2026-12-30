use crate::{api_failure, client, failure, TOTAL_LIMIT};
use std::{
    env,
    ffi::{OsStr, OsString},
    path::Path,
    str,
    sync::atomic::{AtomicBool, Ordering},
    time::Duration,
};
use zodchi_contract::{Client, Failure, FailureKind as K, Request};
use zodchi_disk::Root;
use zodchi_proc::{self as proc, End, Limits, Program};

const AUTH_LIMIT: usize = 1_048_576;
/// The only transport endpoint of the isolated Z.AI Coding Plan profile: the
/// official documented Anthropic-compatible address, fixed in code so no
/// user setting can silently retarget the route.
pub const ZAI_ENDPOINT: &str = "https://api.z.ai/api/anthropic";
const WEB_TOOLS: &str = "WebSearch,WebFetch";
const PLAIN: &str = "You answer one request using the text and images provided. You have no tools or workspace access. Follow the requested answer format.";
const WEB: &str = "You answer one request using the text and images provided. Your only tools are WebSearch and WebFetch. You have no workspace access. Follow the requested answer format.";

/// Only an explicit canonical Claude model ID, never a gateway alias or non-Claude model.
pub fn api_model_name(model: &str) -> bool {
    model.starts_with("claude-")
        && model.len() > "claude-".len()
        && model.len() <= 128
        && model
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

/// Only the GLM models the Z.AI Coding Plan documentation lists for Claude Code,
/// with the optional documented 1M-context suffix. Nothing else is a supported selection.
pub fn zai_model_name(model: &str) -> bool {
    let base = model.strip_suffix("[1m]").unwrap_or(model);
    matches!(base, "glm-5.4" | "glm-5.3" | "glm-5.3-flash")
}

pub fn arguments(request: &Request) -> Result<Vec<String>, Failure> {
    let p = request.parts();
    if p.provider == "claude-api" && (!api_model_name(&p.model) || p.web || !p.images.is_empty()) {
        return Err(api_failure(K::Unsupported, "claude-api"));
    }
    if p.provider == "claude-zai" && (!zai_model_name(&p.model) || p.web || !p.images.is_empty()) {
        return Err(api_failure(K::Unsupported, "claude-zai"));
    }
    if p.fast {
        return Err(failure(K::Unsupported));
    }
    // The isolated Z.AI profile binds its transport in this session settings
    // layer, which the CLI applies above the user, project and local files:
    // the fixed official endpoint is the only address this route can point
    // at, whatever the user's own settings name.
    let settings = if p.provider == "claude-zai" {
        serde_json::json!({
            "disableAllHooks": true,
            "fastMode": false,
            "env": {"ANTHROPIC_BASE_URL": ZAI_ENDPOINT},
            "modelSettings": {(p.model.clone()): {"autoCompactWindow": request.window}},
        })
    } else {
        serde_json::json!({
            "disableAllHooks": true,
            "fastMode": false,
            "modelSettings": {(p.model.clone()): {"autoCompactWindow": request.window}},
        })
    }
    .to_string();
    let mut args = vec!["-p", "--model", p.model.as_str()];
    if let Some(effort) = p.effort.as_deref() {
        args.extend(["--effort", effort]);
    }
    args.extend([
        "--output-format",
        "stream-json",
        "--tools",
        if p.web { WEB_TOOLS } else { "" },
        "--strict-mcp-config",
        "--disable-slash-commands",
        "--no-session-persistence",
        "--safe-mode",
        "--settings",
        settings.as_str(),
        "--system-prompt",
        if p.web { WEB } else { PLAIN },
    ]);
    if p.web {
        args.extend(["--allowedTools", WEB_TOOLS]);
    }
    args.extend([
        "--input-format",
        "stream-json",
        "--verbose",
        "--include-partial-messages",
    ]);
    if let Some(schema) = &p.schema {
        args.extend(["--json-schema", schema.text()]);
    }
    let units = args.iter().fold(0_usize, |total, arg| {
        total.saturating_add(arg.encode_utf16().count())
    });
    if units > 30_000 {
        return Err(failure(K::Unsupported));
    }
    Ok(args.into_iter().map(String::from).collect())
}

fn remove_name(name: &OsStr) -> bool {
    let name = name.to_string_lossy().to_ascii_uppercase();
    if name == "CLAUDE_CODE_OAUTH_TOKEN" {
        return false;
    }
    matches!(name.as_str(), "CLAUDECODE" | "CLAUDE_CODE_ENTRYPOINT")
        || [
            "ANTHROPIC_",
            "CLAUDE_CODE_USE_",
            "AWS_BEARER_TOKEN",
            "ZODCHI_FLOW_",
        ]
        .into_iter()
        .any(|prefix| name.starts_with(prefix))
        || ["API_KEY", "APIKEY", "TOKEN", "SECRET", "PASSWORD"]
            .into_iter()
            .any(|part| name.contains(part))
}

pub fn environment(names: &[OsString]) -> (Vec<OsString>, Vec<(OsString, OsString)>) {
    let remove = names.iter().filter(|n| remove_name(n)).cloned().collect();
    let set = [
        "DISABLE_TELEMETRY",
        "DISABLE_ERROR_REPORTING",
        "DISABLE_AUTOUPDATER",
        "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC",
        "CLAUDE_CODE_DISABLE_FAST_MODE",
    ]
    .into_iter()
    .map(|name| (OsString::from(name), OsString::from("1")))
    .collect();
    (remove, set)
}

pub fn subscription(bytes: &[u8]) -> Result<(), Failure> {
    if bytes.len() > AUTH_LIMIT {
        return Err(failure(K::Auth));
    }
    let text = str::from_utf8(bytes).map_err(|_| failure(K::Auth))?;
    let value = zodchi_json::parse(text, AUTH_LIMIT).map_err(|_| failure(K::Auth))?;
    if value.get("loggedIn").and_then(|v| v.as_bool()) == Some(true)
        && value.get("authMethod").and_then(|v| v.as_str()) == Some("claude.ai")
        && value
            .get("apiProvider")
            .is_none_or(|v| v.as_str() == Some("firstParty"))
    {
        Ok(())
    } else {
        Err(failure(K::Auth))
    }
}

/// The separate API mode is limited to a Console API key already saved by
/// the official CLI. Missing provider/source evidence is not permission to proceed.
pub fn console_api(bytes: &[u8]) -> Result<(), Failure> {
    let refused = || api_failure(K::Auth, "claude-api");
    if bytes.len() > AUTH_LIMIT {
        return Err(refused());
    }
    let text = str::from_utf8(bytes).map_err(|_| refused())?;
    let value = zodchi_json::parse(text, AUTH_LIMIT).map_err(|_| refused())?;
    if value.get("loggedIn").and_then(|v| v.as_bool()) != Some(true)
        || value.get("authMethod").and_then(|v| v.as_str()) != Some("api_key")
    {
        return Err(refused());
    }
    // The CLI reference documents authMethod, but not the provider/source
    // status fields. A CLI that omits either cannot prove this opt-in route
    // before prompt transmission. Do not infer identity or start a session.
    let provider = value.get("apiProvider").and_then(|v| v.as_str());
    let source = value.get("apiKeySource").and_then(|v| v.as_str());
    if provider.is_none() || source.is_none() {
        return Err(api_failure(K::Unsupported, "claude-api"));
    }
    if provider == Some("firstParty") && source == Some("/login managed key") {
        Ok(())
    } else {
        Err(refused())
    }
}

/// The Z.AI Coding Plan route is fail closed. The documented auth status
/// cannot attest who issued an API key, and no pre-send guarantee excludes
/// other credentials or endpoint overrides inside a separate profile, so a
/// generic key-based login is not acceptable: the key could be sent to this
/// route's endpoint from the wrong issuer, and a managed settings entry can
/// still retarget the destination. The minimal supported contract needs a
/// technically verifiable provider-specific credential binding and a
/// pre-send guarantee that the isolated profile names no other credential
/// or override; until such facts are confirmable, every status refuses
/// before anything is sent.
pub fn zai_api(bytes: &[u8]) -> Result<(), Failure> {
    let blocked = || api_failure(K::Unsupported, "claude-zai");
    let refused = || api_failure(K::Auth, "claude-zai");
    if bytes.len() > AUTH_LIMIT {
        return Err(blocked());
    }
    let text = str::from_utf8(bytes).map_err(|_| blocked())?;
    let value = zodchi_json::parse(text, AUTH_LIMIT).map_err(|_| blocked())?;
    // authMethod is the only documented attesting field. A CLI that omits it
    // cannot prove any authorization state; do not infer one.
    match value.get("authMethod").and_then(|v| v.as_str()) {
        None => return Err(blocked()),
        // Documented subscription and other login states belong to other
        // routes; strict separation keeps them out of this one.
        Some("claude.ai" | "oauth_token" | "none" | "third_party" | "api_key_helper") => {
            return Err(refused())
        }
        Some("api_key") => {}
        Some(_) => return Err(refused()),
    }
    // A source that affirmatively names another credential contradicts this
    // profile. An ambiguous source names no confirmable issuer: both fail
    // closed, because neither satisfies the minimal supported contract.
    match value.get("apiKeySource").and_then(|v| v.as_str()) {
        Some("ANTHROPIC_API_KEY" | "apiKeyHelper" | "/login managed key" | "none") => {
            Err(refused())
        }
        _ => Err(blocked()),
    }
}

fn cancelled(cancel: &AtomicBool) -> Result<(), Failure> {
    if cancel.load(Ordering::Acquire) {
        Err(failure(K::Cancelled))
    } else {
        Ok(())
    }
}

fn launch_failure(fault: proc::Fault, cancel: &AtomicBool) -> Failure {
    if cancel.load(Ordering::Acquire) {
        failure(K::Cancelled)
    } else if fault.kind() == proc::Kind::Missing {
        failure(K::Missing)
    } else {
        failure(K::Interrupted)
    }
}

pub fn session<T>(
    exe: &Path,
    cwd: &Root,
    first: &Request,
    cancel: &AtomicBool,
    body: impl FnOnce(&mut dyn Client) -> T,
) -> Result<T, Failure> {
    cancelled(cancel)?;
    let arguments = arguments(first)?;
    let route = first.parts().provider.as_str();
    let strict = matches!(route, "claude-api" | "claude-zai");
    let names: Vec<_> = env::vars_os().map(|(name, _)| name).collect();
    let (mut remove, set) = environment(&names);
    // Keep the existing secret filter in every mode. The opt-in routes also
    // reject inherited subscription OAuth credentials instead of allowing a fallback.
    if strict {
        remove.extend(
            names
                .iter()
                .filter(|name| {
                    name.to_string_lossy()
                        .eq_ignore_ascii_case("CLAUDE_CODE_OAUTH_TOKEN")
                })
                .cloned(),
        );
    }
    let remove: Vec<_> = remove.iter().map(|n| n.as_os_str()).collect();
    let set: Vec<_> = set
        .iter()
        .map(|(name, value)| (name.as_os_str(), value.as_os_str()))
        .collect();
    let auth = ["auth", "status", "--json"].map(OsStr::new);
    let program = Program {
        path: exe,
        args: &auth,
        cwd: cwd.path(),
        remove: &remove,
        set: &set,
    };
    let limits = Limits {
        time: Duration::from_secs(10),
        stdout: AUTH_LIMIT,
        stderr: 65_536,
        queue: 67_108_864,
    };
    cancelled(cancel)?;
    let report = proc::run(program, limits, Vec::new(), cancel)
        .map_err(|fault| launch_failure(fault, cancel))?;
    cancelled(cancel)?;
    match report.end {
        End::Cancelled => return Err(failure(K::Cancelled)),
        End::TimedOut => return Err(failure(K::Timeout)),
        End::Code(0) if report.stdout.omitted == 0 => match route {
            "claude-api" => console_api(&report.stdout.bytes)?,
            "claude-zai" => zai_api(&report.stdout.bytes)?,
            _ => subscription(&report.stdout.bytes)?,
        },
        _ => {
            return Err(if strict {
                api_failure(K::Auth, route)
            } else {
                failure(K::Auth)
            })
        }
    }
    let args: Vec<_> = arguments.iter().map(OsStr::new).collect();
    let program = Program {
        path: exe,
        args: &args,
        cwd: cwd.path(),
        remove: &remove,
        set: &set,
    };
    let limits = Limits {
        time: Duration::MAX,
        stdout: TOTAL_LIMIT,
        ..limits
    };
    cancelled(cancel)?;
    proc::talk(program, limits, cancel, |mut wire| {
        wire.tick(Duration::from_millis(50));
        let result = {
            let mut conversation = client(&mut wire, first);
            body(&mut conversation)
        };
        // A late exit cannot invalidate an answer already delivered.
        let _ = wire.finish();
        result
    })
    .map_err(|fault| launch_failure(fault, cancel))
}
