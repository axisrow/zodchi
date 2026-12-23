//! The Chat Completions API of DeepSeek. It answers one text role that names an output schema,
//! as JSON. A DeepSeek key from the credential store or from DEEPSEEK_API_KEY pays for it. The
//! system curl carries the call. Its whole configuration, the key header included, goes through
//! stdin, so the key reaches neither argv nor the environment of the child, the disk or the
//! result. Nothing is retried and no other provider is asked: an answer that is empty, cut off
//! or off the schema fails the job. No error carries the key, the request, the answer or the
//! message of the API.

use super::decisions::{config, journal_home, resolve, split, stored_key};
use serde_json::{json, Value};
use std::{path::Path, process::Command, time::Duration};

const URL: &str = "https://api.deepseek.com/chat/completions";
const MODEL: &str = "deepseek-flash";
const SERVICE: &str = "deepseek";
/// curl reads at most 10 MiB from one config line, and the body travels on one line.
const MAX_CONFIG: usize = 8 * 1024 * 1024;
const UNKNOWN: &str = "Whether the request was charged is unknown.";
const ENV: &str = "DEEPSEEK_API_KEY";
const MISSING: &str =
    "DEEPSEEK_API_KEY is not set and no key is available from the credential store";

pub fn call(_dir: &Path, request: &Value) -> crate::Res<Value> {
    let role = &request["role"];
    let body = prepare(role, request).map_err(unspent)?;
    let seconds = crate::provider::role_timeout(role)
        .map(|limit| limit.as_secs().max(1))
        .map_err(unspent)?;
    let environment = std::env::var(ENV).ok();
    let raw = resolve(
        journal_home(),
        |home| stored_key(home, SERVICE),
        environment,
    )
    .map_err(|_| unspent(MISSING.to_owned()))?;
    let key = secret(raw.trim()).map_err(unspent)?;
    let input = config(URL, key, &body.to_string(), seconds);
    if input.len() > MAX_CONFIG {
        return Err(unspent(format!(
            "The request needs {} bytes, more than the {MAX_CONFIG} bytes it may take",
            input.len()
        )));
    }
    let (status, text) = send(&input, seconds)?;
    envelope(status, &text, &role["outputSchema"])
}

fn unspent(error: String) -> String {
    format!("{error}. The DeepSeek API was not asked and nothing was spent.")
}

/// Everything checked before money can be spent. Returns the body of the call.
fn prepare(role: &Value, request: &Value) -> crate::Res<Value> {
    let model = role
        .get("model")
        .and_then(Value::as_str)
        .ok_or("The role names no model")?;
    if model != MODEL {
        return Err(format!(
            "DeepSeek serves {MODEL} only, the role names {model}"
        ));
    }
    let effort = role
        .get("effort")
        .and_then(Value::as_str)
        .ok_or("The role names no effort")?;
    let schema = &role["outputSchema"];
    if !schema.is_object() {
        return Err("The DeepSeek role names no output schema for the patch".into());
    }
    let prompt = request
        .get("prompt")
        .and_then(Value::as_str)
        .ok_or("The request has no prompt")?;
    if request
        .get("images")
        .and_then(Value::as_array)
        .is_some_and(|rows| !rows.is_empty())
    {
        return Err("DeepSeek takes no images".into());
    }
    if role.get("webSearch").and_then(Value::as_bool) == Some(true) {
        return Err("DeepSeek takes no web search".into());
    }
    let frame = role["instructions"]
        .as_str()
        .map(str::trim)
        .unwrap_or_default();
    let system = if frame.is_empty() {
        String::from(crate::claude::SYSTEM)
    } else {
        format!("{}\n\n{frame}", crate::claude::SYSTEM)
    };
    let user = format!("{prompt}{}", crate::claude::answer_form(schema));
    Ok(json!({
        "model": model,
        "messages": [
            { "role": "system", "content": system },
            { "role": "user", "content": user }
        ],
        "response_format": { "type": "json_object" },
        "reasoning_effort": effort,
        "stream": false
    }))
}

/// A DeepSeek secret key: printable ASCII without spaces, short enough for one header line.
fn secret(raw: &str) -> crate::Res<&str> {
    let fits = (1..=512).contains(&raw.len()) && raw.bytes().all(|b| b.is_ascii_graphic());
    if fits {
        Ok(raw)
    } else {
        Err("The API key does not have the form of a DeepSeek secret key".into())
    }
}

/// The HTTP status and the body of one call.
fn send(input: &str, seconds: u64) -> crate::Res<(u16, String)> {
    let mut cmd = Command::new(crate::platform::curl().map_err(unspent)?);
    // --disable comes first so that no curlrc takes part. The child gets no variable of the
    // worker but SystemRoot on Windows.
    cmd.args(["--disable", "--config", "-"]).env_clear();
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
        if let Some(root) = std::env::var_os("SystemRoot") {
            cmd.env("SystemRoot", root);
        }
    }
    let limit = Duration::from_secs(seconds + 15);
    let out = crate::process::exchange(cmd, input.as_bytes(), limit).map_err(|e| match e {
        "spawn" => unspent("curl could not be started".into()),
        "timeout" => format!("curl did not finish in time. {UNKNOWN}"),
        other => format!("curl ended without an answer ({other}). {UNKNOWN}"),
    })?;
    split(&out)
}

/// The common provider envelope out of the status and the body of the API.
fn envelope(status: u16, text: &str, schema: &Value) -> crate::Res<Value> {
    if !(200..=299).contains(&status) {
        let said = match status {
            401 | 403 => " and refused the key",
            429 => " and limited the rate",
            _ => "",
        };
        return Err(format!(
            "The DeepSeek API answered {status}{said}. Its message is not kept."
        ));
    }
    let fail = |why: &str| {
        format!("The DeepSeek API accepted the request but {why}. Count it as charged.")
    };
    // The raw body goes no further.
    let answer: Value = serde_json::from_str(text).map_err(|_| fail("its answer is not JSON"))?;
    let model = answer
        .get("model")
        .and_then(Value::as_str)
        .filter(|model| !model.is_empty())
        .ok_or_else(|| fail("its answer names no model"))?;
    let choice = answer
        .pointer("/choices/0")
        .ok_or_else(|| fail("its answer holds no choice"))?;
    if choice.get("finish_reason").and_then(Value::as_str) != Some("stop") {
        return Err(fail(
            "it stopped before the end of the answer, which may be cut off or refused",
        ));
    }
    let content = choice
        .pointer("/message/content")
        .and_then(Value::as_str)
        .ok_or_else(|| fail("its message holds no text"))?;
    let data = super::schema::answer(content, schema).map_err(|why| fail(&why))?;
    let usage = answer.get("usage").unwrap_or(&Value::Null);
    let tokens = tokens(usage).map_err(|why| fail(&why))?;
    Ok(json!({
        "result": { "text": content, "data": data },
        "tokens": tokens,
        "actualModels": [model]
    }))
}

/// The usage of the API under the names of the common envelope. A counter the API did not return
/// stays null, never zero. The prompt tokens already hold the cache hits, so they are not added
/// again. DeepSeek reports no cache creation.
fn tokens(usage: &Value) -> crate::Res<Value> {
    if usage.is_null() {
        return Ok(json!({
            "inputTokens": null,
            "outputTokens": null,
            "cachedInputTokens": null,
            "cacheCreationInputTokens": null
        }));
    }
    if !usage.is_object() {
        return Err("its usage is not an object".into());
    }
    let count = |name: &str| match usage.get(name) {
        None | Some(Value::Null) => Ok(Value::Null),
        Some(value) => value
            .as_u64()
            .map(|n| json!(n))
            .ok_or_else(|| format!("its usage holds a {name} that is not a whole number")),
    };
    Ok(json!({
        "inputTokens": count("prompt_tokens")?,
        "outputTokens": count("completion_tokens")?,
        "cachedInputTokens": count("prompt_cache_hit_tokens")?,
        "cacheCreationInputTokens": null
    }))
}
