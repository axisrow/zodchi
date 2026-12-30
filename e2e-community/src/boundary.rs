//! Exercise the real provider launch paths against copies of this Rust runner only.
use crate::{host::Folder, Case};
use std::io::{self, Write};
use std::process::{Command, ExitCode};
use std::sync::atomic::AtomicBool;
use std::time::Duration;
use zodchi_community::model::{self, Choice};
use zodchi_contract::{Failure, FailureKind, Image, Limits, Request, Spent};

pub const CASES: &[Case] = &[
    ("community-boundary-requests", requests),
    ("community-boundary-records", records),
    ("community-boundary-clients", clients),
    ("community-boundary-turns", turns),
    ("fork-claude-api-boundary", api_clients),
    ("fork-claude-zai-boundary", zai_clients),
];

fn choice(provider: &'static str) -> Choice {
    Choice {
        provider,
        model: "test-model".into(),
        effort: None,
    }
}

fn requests() {
    for provider in ["claude", "codex"] {
        let client = choice(provider);
        for request in [
            model::request(&client, "edit", 4096),
            model::words_request(&client, "choose", &["src/a.rs"], 4096),
            model::search_request(&client, "choose", "a.rs", 4096),
            model::routines_request(&client, "choose", &[], 4096),
        ] {
            let request = request.unwrap();
            let parts = request.parts();
            assert!(!parts.web && parts.images.is_empty() && !request.generates_image());
            assert!(parts.schema.is_some());
        }
    }
}

/// The general request format can represent more than the edit session accepts.
fn outside(client: &Choice) -> Vec<Request> {
    let base = model::request(client, "edit", 4096).unwrap();
    let limits = Limits {
        text: 4096,
        images: 1,
        image_bytes: 8,
        timeout: base.parts().timeout,
    };
    let mut mismatch = base.parts().clone();
    mismatch.provider = if client.provider == "claude" {
        "codex"
    } else {
        "claude"
    }
    .into();
    let mut web = base.parts().clone();
    web.web = true;
    let mut attachment = base.parts().clone();
    attachment
        .images
        .push(Image::new(b"\xff\xd8\xff".as_slice().into(), 8).unwrap());
    let mut requests = vec![
        Request::new(mismatch, limits).unwrap(),
        Request::new(web, limits).unwrap(),
        Request::new(attachment, limits).unwrap(),
    ];
    if client.provider == "codex" {
        let mut output = base.parts().clone();
        output.schema = None;
        requests.push(
            Request::new(output, limits)
                .unwrap()
                .generate_image()
                .unwrap(),
        );
    }
    requests
        .into_iter()
        .map(|request| {
            Request::decode(&request.encode(), request.parts().images.clone(), limits).unwrap()
        })
        .collect()
}

fn refused(error: Failure) {
    assert_eq!(error.kind, FailureKind::Unsupported, "{error:?}");
    assert_eq!(error.spent, Spent::No);
    assert_eq!(error.usage, None);
}

fn records() {
    let folder = Folder::new();
    let root = zodchi_disk::open_fleeting(&folder.path).unwrap();
    let cancel = AtomicBool::new(false);
    for provider in ["claude", "codex"] {
        for first in outside(&choice(provider)) {
            // Even client discovery (which would return Missing) must not happen.
            refused(model::session(provider, &first, &root, &[], &cancel, |_| ()).unwrap_err());
        }
    }
}

fn turns() {
    for claude in [true, false] {
        let requests = crate::command::boundary_turns(claude);
        let [search, edit, repair] = requests.as_slice() else {
            panic!("expected search, edit and repair")
        };
        for part in requests.iter().flatten() {
            for forbidden in [
                PRIVATE,
                "protected_marker",
                "locked.js",
                "BEGIN PRIVATE KEY",
                "A1b2C3d4E5f6",
                "retry the call",
            ] {
                assert!(!part.contains(forbidden), "unexpected data in a Do request");
            }
        }
        assert!(search[2].contains("=== a.js (") && !search[2].contains("retry a"));
        assert!(edit[2].contains("retry a") && edit[2].contains("const kept"));
        assert!(repair[2].contains("It failed at") && !repair[2].contains("=== "));
        assert!(!repair[2].contains("retry a") && !repair[2].contains("const kept"));
    }
}

fn clients() {
    // Do not pass the caller's environment on to any stand-in.
    let folder = Folder::new();
    let result = Command::new(std::env::current_exe().unwrap())
        .env_clear()
        .current_dir(&folder.path)
        .env("TMPDIR", &folder.path)
        .env("TEMP", &folder.path)
        .env("TMP", &folder.path)
        .args(["--child", "check-clients"])
        .status()
        .unwrap();
    assert!(result.success());
}

const ALLOWED: &str = "boundary_allowed_731";
const PRIVATE: &str = "boundary_private_928";

pub(crate) fn check_clients() -> io::Result<ExitCode> {
    // Stage only our own executable, in a fresh folder in this single-threaded child.
    let folder = Folder::new();
    let root = zodchi_disk::open_fleeting(&folder.path).unwrap();
    let path = [root.path().to_owned()];
    let program = std::fs::read(std::env::current_exe()?)?;
    let allowed = format!("fn {ALLOWED}() {{}}\n");
    let private = format!("fn {PRIVATE}() {{}}\n");
    let prepared = zodchi_community::ask::prepare(
        "Update the function",
        &["src/a.rs"],
        &[("src/a.rs", &allowed), ("private.rs", &private)],
    )
    .unwrap();
    let cancel = AtomicBool::new(false);
    for provider in ["claude", "codex"] {
        let name = format!("{provider}{}", std::env::consts::EXE_SUFFIX);
        let name = std::path::Path::new(&name);
        drop(root.stage(name, &program, 0o755).unwrap());
        let client = choice(provider);
        let mut parts = model::request(&client, "edit", 4096)
            .unwrap()
            .parts()
            .clone();
        parts.timeout = Duration::from_secs(10);
        let limits = Limits {
            text: 4096,
            images: 0,
            image_bytes: 0,
            timeout: Duration::from_secs(10),
        };
        let first = Request::new(parts, limits).unwrap();
        let mut parts = model::request(&client, &prepared.text, 4096)
            .unwrap()
            .parts()
            .clone();
        parts.timeout = limits.timeout;
        let edit = Request::new(parts, limits).unwrap();
        model::session(provider, &first, &root, &path, &cancel, |session| {
            // The caller may submit a different first turn, or change a later one.
            for _ in 0..2 {
                for other in outside(&client) {
                    refused(
                        session
                            .ask(&other, &cancel, &mut |_| panic!("unexpected event"))
                            .unwrap_err(),
                    );
                }
                let answer = session.ask(&first, &cancel, &mut |_| {}).unwrap();
                assert_eq!(answer.text, r#"{"edits":[],"files":[]}"#);
                assert_eq!(answer.artifact, None);
            }
            let answer = session.ask(&edit, &cancel, &mut |_| {}).unwrap();
            assert_eq!(answer.text, r#"{"edits":[],"files":[]}"#);
            assert_eq!(answer.artifact, None);
        })
        .unwrap();
        root.remove(root.pin(name).unwrap()).unwrap();
    }
    Ok(ExitCode::SUCCESS)
}

const API_MODEL: &str = "claude-sonnet-5-6";
const API_CASE: &str = "api-case";
const API_STARTED: &str = "api-print-started";

fn api_clients() {
    // All values are invented. The test process and the stand-in do not
    // inherit the caller's real login, environment, settings or API keys.
    let folder = Folder::new();
    let mut child = Command::new(std::env::current_exe().unwrap());
    child
        .env_clear()
        .current_dir(&folder.path)
        .env("TMPDIR", &folder.path)
        .env("TEMP", &folder.path)
        .env("TMP", &folder.path)
        .args(["--child", "check-api-clients"]);
    for name in [
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "ANTHROPIC_BASE_URL",
        "CLAUDE_CODE_OAUTH_TOKEN",
        "OTHER_API_KEY",
        "AWS_BEARER_TOKEN",
    ] {
        child.env(name, "synthetic-only");
    }
    assert!(child.status().unwrap().success());
}

pub(crate) fn check_api_clients() -> io::Result<ExitCode> {
    let folder = Folder::new();
    let root = zodchi_disk::open_fleeting(&folder.path).unwrap();
    let path = [root.path().to_owned()];
    let program = std::fs::read(std::env::current_exe()?)?;
    let name = format!("claude{}", std::env::consts::EXE_SUFFIX);
    let name = std::path::Path::new(&name);
    drop(root.stage(name, &program, 0o755).unwrap());
    let cancel = AtomicBool::new(false);
    let api = Choice {
        provider: "claude-api",
        model: API_MODEL.into(),
        effort: None,
    };
    let first = model::request(&api, "edit", 4096).unwrap();
    let scenario = folder.path.join(API_CASE);
    let started = folder.path.join(API_STARTED);
    for case in [
        "auth-subscription",
        "auth-missing-provider",
        "auth-missing-source",
        "auth-documented-only",
        "auth-other-provider",
        "auth-other-source",
        "auth-false",
        "auth-duplicate",
        "auth-error-exit",
    ] {
        std::fs::write(&scenario, case)?;
        let error = model::session("claude-api", &first, &root, &path, &cancel, |_| {
            panic!("failed preflight reached the live session")
        })
        .unwrap_err();
        let expected = match case {
            "auth-missing-provider" | "auth-missing-source" | "auth-documented-only" => {
                FailureKind::Unsupported
            }
            _ => FailureKind::Auth,
        };
        assert_eq!(error.kind, expected, "{case}");
        assert_eq!(error.spent, Spent::No, "{case}");
        assert!(!started.exists(), "{case}");
    }

    // Subscription mode must still refuse API credentials, even when they
    // would be accepted by the new explicitly chosen mode.
    std::fs::write(&scenario, "default-with-api-status")?;
    let subscription = model::request(&choice("claude"), "edit", 4096).unwrap();
    let error = model::session("claude", &subscription, &root, &path, &cancel, |_| {
        panic!("subscription guard was weakened")
    })
    .unwrap_err();
    assert_eq!(error.kind, FailureKind::Auth);
    assert_eq!(error.spent, Spent::No);
    assert!(!started.exists());

    // A caller constructing the Request directly still cannot use the API
    // route to ask for a non-Claude model or an unverified alias.
    std::fs::write(&scenario, "success")?;
    for model in ["glm-test", "sonnet"] {
        let wrong_model = Choice {
            model: model.into(),
            ..api.clone()
        };
        let request = model::request(&wrong_model, "edit", 4096).unwrap();
        refused(model::session("claude-api", &request, &root, &path, &cancel, |_| ()).unwrap_err());
        assert!(!started.exists());
    }
    for case in [
        "bad-init-key",
        "bad-init-model",
        "bad-actual-model",
        "missing-model-usage",
        "mixed-model-usage",
        "missing-actual-model",
        "zero-model-usage",
        "missing-token-usage",
    ] {
        std::fs::write(&scenario, case)?;
        model::session("claude-api", &first, &root, &path, &cancel, |session| {
            let error = session.ask(&first, &cancel, &mut |_| {}).unwrap_err();
            assert!(
                matches!(error.kind, FailureKind::Protocol | FailureKind::Auth),
                "{case}: {error:?}"
            );
            assert_ne!(error.spent, Spent::No, "{case}");
        })
        .unwrap();
        assert!(started.exists(), "{case}");
        std::fs::remove_file(&started)?;
    }

    std::fs::write(&scenario, "success")?;
    model::session("claude-api", &first, &root, &path, &cancel, |session| {
        // A subscription request cannot continue an API conversation.
        refused(
            session
                .ask(&subscription, &cancel, &mut |_| panic!("unexpected send"))
                .unwrap_err(),
        );
        for _ in 0..2 {
            let answer = session.ask(&first, &cancel, &mut |_| {}).unwrap();
            assert_eq!(answer.text, r#"{"edits":[],"files":[]}"#);
            assert_eq!(answer.models, [API_MODEL]);
            assert_eq!(answer.usage.input, Some(10));
            assert_eq!(answer.usage.output, Some(5));
        }
    })
    .unwrap();
    assert!(started.exists());
    root.remove(root.pin(name).unwrap()).unwrap();
    std::fs::remove_file(started)?;
    std::fs::remove_file(scenario)?;
    Ok(ExitCode::SUCCESS)
}

fn api_claude(args: &[&str], case: &str) -> io::Result<ExitCode> {
    // Assert the product's child-process boundary using invented values only.
    for name in [
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "ANTHROPIC_BASE_URL",
        "OTHER_API_KEY",
        "AWS_BEARER_TOKEN",
    ] {
        assert!(std::env::var_os(name).is_none(), "{name}");
    }
    if case == "default-with-api-status" {
        assert_eq!(
            std::env::var("CLAUDE_CODE_OAUTH_TOKEN").as_deref(),
            Ok("synthetic-only")
        );
    } else {
        assert!(std::env::var_os("CLAUDE_CODE_OAUTH_TOKEN").is_none());
    }
    if args == ["auth", "status", "--json"] {
        let status = match case {
            "auth-subscription" => {
                r#"{"loggedIn":true,"authMethod":"claude.ai","apiProvider":"firstParty"}"#
            }
            "auth-missing-provider" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiKeySource":"/login managed key"}"#
            }
            "auth-missing-source" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiProvider":"firstParty"}"#
            }
            "auth-documented-only" => {
                // A plausible status with only fields the CLI reference
                // documents (plus the existing loggedIn result).
                r#"{"loggedIn":true,"authMethod":"api_key","configDirectory":"/synthetic/config","loginExpiresAt":null}"#
            }
            "auth-other-provider" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiProvider":"gateway","apiKeySource":"/login managed key"}"#
            }
            "auth-other-source" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiProvider":"firstParty","apiKeySource":"ANTHROPIC_API_KEY"}"#
            }
            "auth-false" => {
                r#"{"loggedIn":false,"authMethod":"api_key","apiProvider":"firstParty","apiKeySource":"/login managed key"}"#
            }
            "auth-duplicate" => {
                r#"{"loggedIn":false,"loggedIn":true,"authMethod":"api_key","apiProvider":"firstParty","apiKeySource":"/login managed key"}"#
            }
            _ => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiProvider":"firstParty","apiKeySource":"/login managed key"}"#
            }
        };
        send(status)?;
        return Ok(if case == "auth-error-exit" {
            ExitCode::FAILURE
        } else {
            ExitCode::SUCCESS
        });
    }
    std::fs::write(API_STARTED, "")?;
    assert_eq!(
        args.iter()
            .position(|arg| *arg == "--model")
            .and_then(|at| args.get(at + 1)),
        Some(&API_MODEL)
    );
    let tools: Vec<_> = args
        .windows(2)
        .filter(|pair| pair[0] == "--tools")
        .map(|pair| pair[1])
        .collect();
    assert_eq!(tools, [""]);
    assert!(args.contains(&"--strict-mcp-config") && args.contains(&"--safe-mode"));
    assert!(args.contains(&"--no-session-persistence") && !args.contains(&"--allowedTools"));
    for turn in 0..if case == "success" { 2 } else { 1 } {
        let sent = receive(r#""content":[{"type":"text","text":""#)?;
        assert!(sent.trim_end().ends_with(r#"edit"}]}}"#));
        if turn == 0 {
            let source = if case == "bad-init-key" {
                "none"
            } else {
                "/login managed key"
            };
            let model = if case == "bad-init-model" {
                "other-model"
            } else {
                API_MODEL
            };
            send(&format!(
                r#"{{"type":"system","subtype":"init","apiKeySource":"{source}","model":"{model}"}}"#
            ))?;
        }
        let model = if case == "bad-actual-model" {
            "other-model"
        } else {
            API_MODEL
        };
        if case != "missing-actual-model" {
            send(&format!(
                r#"{{"type":"assistant","message":{{"model":"{model}"}}}}"#
            ))?;
        }
        let usage = if case == "missing-token-usage" {
            ""
        } else {
            r#","usage":{"input_tokens":10,"output_tokens":5}"#
        };
        // The documented modelUsage totals are cumulative over the session,
        // so a second successful turn reports the advanced totals.
        let (total_in, total_out) = if case == "success" && turn == 1 {
            (20, 10)
        } else {
            (10, 5)
        };
        let model_usage = match case {
            "missing-model-usage" => String::new(),
            "mixed-model-usage" => format!(
                r#","modelUsage":{{"{API_MODEL}":{{"inputTokens":10,"outputTokens":5}},"other-model":{{"inputTokens":1,"outputTokens":1}}}}"#
            ),
            "zero-model-usage" => {
                format!(r#","modelUsage":{{"{API_MODEL}":{{"inputTokens":0,"outputTokens":0}}}}"#)
            }
            _ => {
                format!(
                    r#","modelUsage":{{"{API_MODEL}":{{"inputTokens":{total_in},"outputTokens":{total_out}}}}}"#
                )
            }
        };
        send(&format!(
            r#"{{"type":"result","structured_output":{{"edits":[],"files":[]}}{usage}{model_usage}}}"#
        ))?;
    }
    Ok(ExitCode::SUCCESS)
}

const ZAI_MODEL: &str = "glm-5.4";
/// The fixed official endpoint of the isolated profile, written apart from
/// the product: the stand-in fails the case unless the route binds it.
const ZAI_ENDPOINT: &str = "https://api.z.ai/api/anthropic";

fn zai_clients() {
    // All values are invented. The test process and the stand-in do not
    // inherit the caller's real login, environment, settings or API keys.
    let folder = Folder::new();
    let mut child = Command::new(std::env::current_exe().unwrap());
    child
        .env_clear()
        .current_dir(&folder.path)
        .env("TMPDIR", &folder.path)
        .env("TEMP", &folder.path)
        .env("TMP", &folder.path)
        .args(["--child", "check-zai-clients"]);
    for name in [
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "ANTHROPIC_BASE_URL",
        "CLAUDE_CODE_OAUTH_TOKEN",
        "OTHER_API_KEY",
        "AWS_BEARER_TOKEN",
    ] {
        child.env(name, "synthetic-only");
    }
    assert!(child.status().unwrap().success());
}

pub(crate) fn check_zai_clients() -> io::Result<ExitCode> {
    let folder = Folder::new();
    let root = zodchi_disk::open_fleeting(&folder.path).unwrap();
    let path = [root.path().to_owned()];
    let program = std::fs::read(std::env::current_exe()?)?;
    let name = format!("claude{}", std::env::consts::EXE_SUFFIX);
    let name = std::path::Path::new(&name);
    drop(root.stage(name, &program, 0o755).unwrap());
    let cancel = AtomicBool::new(false);
    let zai = Choice {
        provider: "claude-zai",
        model: ZAI_MODEL.into(),
        effort: None,
    };
    let first = model::request(&zai, "edit", 4096).unwrap();
    let scenario = folder.path.join(API_CASE);
    let started = folder.path.join(API_STARTED);
    // The preflight refuses every documented subscription and Console state
    // before any launch. The observed shape is the real status of a
    // Z.AI-configured profile: only the stored subscription login with no
    // key-source field, which belongs to the subscription route.
    for case in [
        "zai-auth-observed",
        "zai-auth-claudeai",
        "zai-auth-third-party",
        "zai-auth-none",
        "zai-auth-error-exit",
        "zai-auth-console-key",
        "zai-auth-generic-key",
        "zai-auth-missing-field",
    ] {
        std::fs::write(&scenario, case)?;
        let error = model::session("claude-zai", &first, &root, &path, &cancel, |_| {
            panic!("failed preflight reached the live session")
        })
        .unwrap_err();
        let expected = if case == "zai-auth-missing-field" {
            FailureKind::Unsupported
        } else {
            FailureKind::Auth
        };
        assert_eq!(error.kind, expected, "{case}");
        assert_eq!(error.spent, Spent::No, "{case}");
        assert!(!started.exists(), "{case}");
    }

    // The subscription route stays closed under the observed OAuth-only
    // login, whose stored credentials the opt-in route also strips.
    std::fs::write(&scenario, "zai-sub-observed-status")?;
    let subscription = model::request(&choice("claude"), "edit", 4096).unwrap();
    let error = model::session("claude", &subscription, &root, &path, &cancel, |_| {
        panic!("subscription guard was weakened")
    })
    .unwrap_err();
    assert_eq!(error.kind, FailureKind::Auth);
    assert_eq!(error.spent, Spent::No);
    assert!(!started.exists());

    // A caller constructing the Request directly still cannot use the route
    // for a model outside the documented Z.AI selection.
    std::fs::write(&scenario, "zai-success")?;
    for model in ["sonnet", "glm-5.5", "glm-5.4-turbo"] {
        let wrong_model = Choice {
            model: model.into(),
            ..zai.clone()
        };
        let request = model::request(&wrong_model, "edit", 4096).unwrap();
        refused(model::session("claude-zai", &request, &root, &path, &cancel, |_| ()).unwrap_err());
        assert!(!started.exists());
    }

    // A key-based profile may start a session; every turn must then carry
    // the native receipts: the exact requested GLM model, a serving backend,
    // and usage consistent with the exact model's own totals.
    for case in [
        "zai-bad-init-source",
        "zai-bad-init-model",
        "zai-bad-actual-model",
        "zai-missing-actual-model",
        "zai-missing-model-usage",
        "zai-mixed-model-usage",
        "zai-zero-model-usage",
        "zai-provider-missing",
        "zai-provider-blank",
        "zai-provider-firstparty",
        "zai-usage-contradiction",
        "zai-missing-token-usage",
    ] {
        std::fs::write(&scenario, case)?;
        model::session("claude-zai", &first, &root, &path, &cancel, |session| {
            let attempted = session.ask(&first, &cancel, &mut |_| {});
            let Err(error) = attempted else {
                panic!("{case}: the turn answered instead of refusing")
            };
            assert!(
                matches!(
                    error.kind,
                    FailureKind::Protocol | FailureKind::Auth | FailureKind::Unsupported
                ),
                "{case}: {error:?}"
            );
            assert_ne!(error.spent, Spent::No, "{case}");
        })
        .unwrap();
        assert!(started.exists(), "{case}");
        std::fs::remove_file(&started)?;
    }

    // The cumulative modelUsage must advance exactly by this turn's own
    // usage; a stalled total contradicts the aggregate of the second turn.
    std::fs::write(&scenario, "zai-usage-not-cumulative")?;
    model::session("claude-zai", &first, &root, &path, &cancel, |session| {
        session.ask(&first, &cancel, &mut |_| {}).unwrap();
        let error = session.ask(&first, &cancel, &mut |_| {}).unwrap_err();
        assert_eq!(error.kind, FailureKind::Protocol, "{error:?}");
        assert_ne!(error.spent, Spent::No);
    })
    .unwrap();
    assert!(started.exists());
    std::fs::remove_file(&started)?;

    std::fs::write(&scenario, "zai-success")?;
    model::session("claude-zai", &first, &root, &path, &cancel, |session| {
        // A subscription request cannot continue a Z.AI conversation.
        refused(
            session
                .ask(&subscription, &cancel, &mut |_| panic!("unexpected send"))
                .unwrap_err(),
        );
        for _ in 0..2 {
            let answer = session.ask(&first, &cancel, &mut |_| {}).unwrap();
            assert_eq!(answer.text, r#"{"edits":[],"files":[]}"#);
            assert_eq!(answer.models, [ZAI_MODEL]);
            assert_eq!(answer.usage.input, Some(10));
            assert_eq!(answer.usage.output, Some(5));
        }
    })
    .unwrap();
    assert!(started.exists());
    std::fs::remove_file(&started)?;

    // The documented [1m] suffix is requested as written and stripped on the
    // wire: the init may echo either spelling, the rest must use the wire one.
    let one_m = Choice {
        model: "glm-5.3-flash[1m]".into(),
        ..zai.clone()
    };
    let one_m_request = model::request(&one_m, "edit", 4096).unwrap();
    std::fs::write(&scenario, "zai-success-1m")?;
    model::session(
        "claude-zai",
        &one_m_request,
        &root,
        &path,
        &cancel,
        |session| {
            let answer = session.ask(&one_m_request, &cancel, &mut |_| {}).unwrap();
            assert_eq!(answer.models, ["glm-5.3-flash"]);
            assert_eq!(answer.usage.input, Some(10));
            assert_eq!(answer.usage.output, Some(5));
        },
    )
    .unwrap();
    assert!(started.exists());
    root.remove(root.pin(name).unwrap()).unwrap();
    std::fs::remove_file(started)?;
    std::fs::remove_file(scenario)?;
    Ok(ExitCode::SUCCESS)
}

fn zai_claude(args: &[&str], case: &str) -> io::Result<ExitCode> {
    // Assert the product's child-process boundary using invented values only.
    for name in [
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "ANTHROPIC_BASE_URL",
        "OTHER_API_KEY",
        "AWS_BEARER_TOKEN",
    ] {
        assert!(std::env::var_os(name).is_none(), "{name}");
    }
    // The subscription route keeps its own OAuth credential; the opt-in
    // route must strip it instead of allowing a fallback.
    if case == "zai-sub-observed-status" {
        assert_eq!(
            std::env::var("CLAUDE_CODE_OAUTH_TOKEN").as_deref(),
            Ok("synthetic-only")
        );
    } else {
        assert!(std::env::var_os("CLAUDE_CODE_OAUTH_TOKEN").is_none());
    }
    if args == ["auth", "status", "--json"] {
        let status = match case {
            // The actually observed status of a Z.AI-configured profile: the
            // stored subscription login and no key-source field at all.
            "zai-auth-observed" | "zai-sub-observed-status" => {
                r#"{"loggedIn":true,"authMethod":"oauth_token","apiProvider":"firstParty","analyticsDisabled":false,"projectsDirectory":"/synthetic/projects","configDirectory":"/synthetic/.claude","loginExpiresAt":null,"consoleProfileSignInOffered":true}"#
            }
            "zai-auth-claudeai" => r#"{"loggedIn":true,"authMethod":"claude.ai"}"#,
            "zai-auth-third-party" => r#"{"loggedIn":true,"authMethod":"third_party"}"#,
            "zai-auth-none" => r#"{"loggedIn":false,"authMethod":"none"}"#,
            "zai-auth-missing-field" => {
                r#"{"loggedIn":true,"configDirectory":"/synthetic/.claude"}"#
            }
            // A Console login that the other explicit mode would accept.
            "zai-auth-console-key" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiProvider":"firstParty","apiKeySource":"/login managed key"}"#
            }
            // A generic environment key that is not the documented Z.AI token.
            "zai-auth-generic-key" => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiKeySource":"ANTHROPIC_API_KEY"}"#
            }
            // The mock credential source of every session scenario: a
            // key-based login whose source names the documented variable.
            // Its issuer is not attested and the route does not claim it.
            _ => {
                r#"{"loggedIn":true,"authMethod":"api_key","apiKeySource":"ANTHROPIC_AUTH_TOKEN"}"#
            }
        };
        send(status)?;
        return Ok(if case == "zai-auth-error-exit" {
            ExitCode::FAILURE
        } else {
            ExitCode::SUCCESS
        });
    }
    std::fs::write(API_STARTED, "")?;
    // The isolated profile binds the transport in the session settings
    // layer, which the CLI applies above user, project and local files: the
    // fixed official endpoint is the only address this route names.
    let binding = format!(r#""ANTHROPIC_BASE_URL":"{ZAI_ENDPOINT}""#);
    assert_eq!(
        args.iter()
            .position(|arg| *arg == "--settings")
            .and_then(|at| args.get(at + 1))
            .map(|settings| settings.contains(&binding)),
        Some(true)
    );
    let requested = if case == "zai-success-1m" {
        "glm-5.3-flash[1m]"
    } else {
        ZAI_MODEL
    };
    assert_eq!(
        args.iter()
            .position(|arg| *arg == "--model")
            .and_then(|at| args.get(at + 1)),
        Some(&requested)
    );
    let tools: Vec<_> = args
        .windows(2)
        .filter(|pair| pair[0] == "--tools")
        .map(|pair| pair[1])
        .collect();
    assert_eq!(tools, [""]);
    assert!(args.contains(&"--strict-mcp-config") && args.contains(&"--safe-mode"));
    assert!(args.contains(&"--no-session-persistence") && !args.contains(&"--allowedTools"));
    let wire = if case == "zai-success-1m" {
        "glm-5.3-flash"
    } else {
        ZAI_MODEL
    };
    let turns = if case == "zai-success" || case == "zai-usage-not-cumulative" {
        2
    } else {
        1
    };
    for turn in 0..turns {
        let sent = receive(r#""content":[{"type":"text","text":""#)?;
        assert!(sent.trim_end().ends_with(r#"edit"}]}}"#));
        if turn == 0 {
            let source = if case == "zai-bad-init-source" {
                "/login managed key"
            } else {
                "none"
            };
            let model = match case {
                "zai-bad-init-model" => "glm-5.3-flash",
                "zai-success-1m" => requested,
                _ => ZAI_MODEL,
            };
            send(&format!(
                r#"{{"type":"system","subtype":"init","apiKeySource":"{source}","model":"{model}"}}"#
            ))?;
        }
        let model = if case == "zai-bad-actual-model" {
            "claude-sonnet-5-6"
        } else {
            wire
        };
        if case != "zai-missing-actual-model" {
            send(&format!(
                r#"{{"type":"assistant","message":{{"model":"{model}"}}}}"#
            ))?;
        }
        let usage = if case == "zai-usage-contradiction" {
            r#","usage":{"input_tokens":999,"output_tokens":777}"#
        } else if case == "zai-missing-token-usage" {
            ""
        } else {
            r#","usage":{"input_tokens":10,"output_tokens":5}"#
        };
        // The documented totals are cumulative; the stalled second total of
        // the not-cumulative case contradicts the turn's own aggregate.
        let (total_in, total_out) = if case == "zai-success" && turn == 1 {
            (20, 10)
        } else {
            (10, 5)
        };
        let provider = match case {
            "zai-provider-missing" => "",
            "zai-provider-firstparty" => r#","provider":"firstParty""#,
            "zai-provider-blank" => r#","provider":"   ""#,
            _ => r#","provider":"gateway""#,
        };
        let model_usage = match case {
            "zai-missing-model-usage" => String::new(),
            "zai-mixed-model-usage" => format!(
                r#","modelUsage":{{"{wire}":{{"inputTokens":10,"outputTokens":5{provider}}},"other-model":{{"inputTokens":1,"outputTokens":1}}}}"#
            ),
            "zai-zero-model-usage" => format!(
                r#","modelUsage":{{"{wire}":{{"inputTokens":0,"outputTokens":0{provider}}}}}"#
            ),
            _ => format!(
                r#","modelUsage":{{"{wire}":{{"inputTokens":{total_in},"outputTokens":{total_out}{provider}}}}}"#
            ),
        };
        send(&format!(
            r#"{{"type":"result","structured_output":{{"edits":[],"files":[]}}{usage}{model_usage}}}"#
        ))?;
    }
    Ok(ExitCode::SUCCESS)
}

fn send(line: &str) -> io::Result<()> {
    writeln!(io::stdout(), "{line}")
}

fn receive(expected: &str) -> io::Result<String> {
    let mut line = String::new();
    io::stdin().read_line(&mut line)?;
    assert!(line.contains(expected), "{line}");
    Ok(line)
}

fn check_edit(line: &str, prefix: &str) {
    let (_, input) = line.split_once(prefix).unwrap();
    let (text, _) = input.split_once(r#""}]"#).unwrap();
    assert!(text.contains(ALLOWED), "{line}");
    assert!(!line.contains(PRIVATE), "{line}");
}

pub(crate) fn claude(args: &[&str]) -> io::Result<ExitCode> {
    if let Ok(case) = std::fs::read_to_string(API_CASE) {
        if case.starts_with("zai-") {
            return zai_claude(args, &case);
        }
        return api_claude(args, &case);
    }
    if args == ["auth", "status", "--json"] {
        send(r#"{"loggedIn":true,"authMethod":"claude.ai"}"#)?;
    } else {
        let tools: Vec<_> = args
            .windows(2)
            .filter(|p| p[0] == "--tools")
            .map(|p| p[1])
            .collect();
        assert_eq!(tools, [""]);
        assert!(args.contains(&"--strict-mcp-config"));
        assert!(!args.contains(&"--allowedTools"));
        let content = r#""content":[{"type":"text","text":""#;
        for turn in 0..3 {
            let message = receive(content)?;
            if turn < 2 {
                assert!(message.trim_end().ends_with(r#"edit"}]}}"#));
            } else {
                check_edit(&message, content);
            }
            send(r#"{"type":"result","structured_output":{"edits":[],"files":[]}}"#)?;
        }
    }
    Ok(ExitCode::SUCCESS)
}

pub(crate) fn codex(args: &[&str]) -> io::Result<ExitCode> {
    for setting in [
        r#"web_search="disabled""#,
        "features.image_generation=false",
        "features.browser_use=false",
    ] {
        let key = setting.split_once('=').unwrap().0;
        let values: Vec<_> = args
            .windows(2)
            .filter(|p| p[0] == "-c" && p[1].split_once('=').is_some_and(|(k, _)| k == key))
            .map(|p| p[1])
            .collect();
        assert_eq!(values, [setting]);
    }
    receive(r#""method":"initialize""#)?;
    send(r#"{"id":1,"result":{}}"#)?;
    receive(r#""method":"initialized""#)?;
    receive(r#""method":"config/read""#)?;
    send(r#"{"id":2,"result":{"config":{}}}"#)?;
    receive(r#""method":"thread/start""#)?;
    send(
        r#"{"id":3,"result":{"thread":{"id":"t"},"model":"test-model","approvalPolicy":"never","sandbox":{"type":"readOnly"}}}"#,
    )?;
    for id in [4, 5, 6] {
        let turn = receive(r#""method":"turn/start""#)?;
        if id == 6 {
            check_edit(&turn, r#""input":[{"type":"text","text":""#);
        } else {
            assert!(turn.contains(r#""input":[{"type":"text","text":"edit"}]"#));
        }
        writeln!(
            io::stdout(),
            r#"{{"id":{id},"result":{{"turn":{{"id":"a"}}}}}}"#
        )?;
        send(
            r#"{"method":"item/completed","params":{"item":{"type":"agentMessage","text":"{\"edits\":[],\"files\":[]}"}}}"#,
        )?;
        send(r#"{"method":"turn/completed","params":{"turn":{"id":"a","status":"completed"}}}"#)?;
    }
    Ok(ExitCode::SUCCESS)
}
