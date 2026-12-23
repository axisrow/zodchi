//! The DeepSeek route of the gateway: one explicit text role that answers with a patch.
use crate::lab::gateway_client::*;
use crate::lab::*;
use serde_json::{json, Value};

const PROVIDER: [&str; 4] = ["--provider", "deepseek", "--model", "deepseek-flash"];
const PATCH: &str = r#"{"edits":[{"file":"app/greet.js","old":"'hello'","new":"'hi'"}]}"#;
const GREETING: &str = "export const greeting = 'hello';\n";
const REFUSED: &str = "invalid provider or missing model";
const UNASKED: &str = "The DeepSeek API was not asked and nothing was spent.";
const NO_KEY: &str =
    "DEEPSEEK_API_KEY is not set and no key is available from the credential store";
const BAD_KEY: &str = "The API key does not have the form of a DeepSeek secret key";
/// One change to the patch role.
type Change = fn(&mut Value);

/// The one role of the route, as a repository role file names it: a text that answers with a patch.
fn role() -> Value {
    json!({
        "description": "A patch for the request, as JSON.",
        "mode": "expert",
        "kind": "text",
        "model": "deepseek-flash",
        "effort": "none",
        "instructions": "Change only what the request names.",
        "outputSchema": {
            "type": "object",
            "required": ["edits"],
            "properties": {
                "edits": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "required": ["file", "old", "new"],
                        "properties": {
                            "file": {"type": "string"},
                            "old": {"type": "string"},
                            "new": {"type": "string"}
                        }
                    }
                }
            }
        },
        "timeoutMin": 1
    })
}

/// A real `run` of the patch role. The store stays closed, so a key can only come from the
/// environment, and a malformed one stops the worker before any transport starts.
fn start(l: &Lab, key: &str, extra: &[&str], secret: Option<&str>) -> Out {
    let mut c = l.gw(&[
        "run",
        "--context",
        ".",
        "--key",
        key,
        "--role",
        "patch",
        "--prompt",
        "p.txt",
        "--wait-sec",
        "20",
    ]);
    c.args(extra)
        .env("ZODCHI_TEST_PRIVATE_ROOT", l.tools.clone());
    if let Some(secret) = secret {
        c.env("DEEPSEEK_API_KEY", secret);
    }
    l.launch(&mut c, &[])
}

/// A lab with the patch role and a prompt, and the request a real `run` stored for it.
fn stored() -> (Lab, Value) {
    let l = Lab::new();
    put(l.path(".zodchi/roles/patch.json"), role().to_string());
    l.write("p.txt", "Replace the greeting.\n");
    l.write(".zodchi/facts.md", "The greeting lives in app/greet.js.\n");
    let out = start(&l, "stored", &PROVIDER, Some("bad key"));
    assert_eq!(out.code, 2, "{}", out.stderr);
    let job = l.job("stored");
    let error = failed(&json_file(job.join("final.json")));
    assert_eq!(error, format!("{BAD_KEY}. {UNASKED}"));
    (l, json_file(job.join("request.json")))
}

/// The stored request in the offline worker. Its transport asks the stub and counts the calls.
fn ask_with(l: &Lab, key: &str, request: &Value, sandbox: Value, key_env: Option<&str>) -> Value {
    l.write("sandbox.json", sandbox.to_string());
    l.queue(key, request);
    let mut c = l.work_cmd(key, true);
    match key_env {
        Some(value) => {
            c.env("DEEPSEEK_API_KEY", value);
        }
        None => {
            c.env_remove("DEEPSEEK_API_KEY");
        }
    }
    l.launch(&mut c, &[]).ok();
    json_file(l.job(key).join("final.json"))
}

fn ask(l: &Lab, key: &str, request: &Value, answer: &str) -> Value {
    ask_with(
        l,
        key,
        request,
        json!({ "wire": answer }),
        Some(&fake_deepseek(1)),
    )
}

fn succeeded(done: &Value) {
    assert_eq!(done["status"], "succeeded", "{done}");
}

/// The error of a failed job. A failed job holds no answer, tokens or model to go on.
fn failed(done: &Value) -> String {
    assert_eq!(done["status"], "failed", "{done}");
    assert!(done["result"].is_null(), "{done}");
    assert!(
        done.get("tokens").is_none() && done.get("actualModels").is_none(),
        "{done}"
    );
    let error = done["error"].as_str().expect("error text").to_owned();
    assert!(!error.is_empty());
    error
}

fn calls(l: &Lab) -> usize {
    let log = l.path("transport.log");
    if log.is_file() {
        l.read("transport.log").lines().count()
    } else {
        0
    }
}

fn has(l: &Lab, text: &str) -> bool {
    l.read("config.txt").contains(text)
}

fn fake_deepseek(n: u8) -> String {
    format!("deepseek-fixture-{n:028}")
}

/// One chat completion as DeepSeek documents it, without usage.
fn completion(content: Value, finish: &str) -> Value {
    json!({
        "id": "chatcmpl-fixture",
        "object": "chat.completion",
        "created": 1,
        "model": "deepseek-flash",
        "choices": [{
            "index": 0,
            "message": {"role": "assistant", "content": content},
            "finish_reason": finish
        }]
    })
}

/// The usage of DeepSeek as it documents it: the prompt tokens already hold the cache hits.
fn usage() -> Value {
    json!({
        "prompt_tokens": 120,
        "completion_tokens": 7,
        "total_tokens": 127,
        "prompt_cache_hit_tokens": 100,
        "prompt_cache_miss_tokens": 20,
        "prompt_tokens_details": {"cached_tokens": 100}
    })
}

/// The body curl prints and the HTTP status it writes after the last newline.
fn wire(answer: Value) -> String {
    format!("{answer}\n200")
}

/// The value of one quoted config line, read back the way curl reads it.
fn unquote(line: &str) -> String {
    let inner = line
        .strip_prefix('"')
        .and_then(|line| line.strip_suffix('"'))
        .expect("quoted value");
    let mut out = String::new();
    let mut chars = inner.chars();
    while let Some(c) = chars.next() {
        match c {
            '\\' => match chars.next().expect("escaped character") {
                'n' => out.push('\n'),
                'r' => out.push('\r'),
                't' => out.push('\t'),
                'v' => out.push('\u{b}'),
                other => out.push(other),
            },
            '"' => panic!("a bare quote ends the value early"),
            other => out.push(other),
        }
    }
    out
}

/// The request body of the last transport call.
fn request_body(l: &Lab) -> Value {
    let text = l.read("config.txt");
    let data = text
        .lines()
        .find_map(|line| line.strip_prefix("data-binary = "))
        .expect("body line");
    serde_json::from_str(&unquote(data)).expect("JSON body")
}

pub fn run() {
    scenario(
        "deepseek run is an explicit route to one model",
        &[648],
        || {
            let l = Lab::new();
            put(l.path(".zodchi/roles/patch.json"), role().to_string());
            l.write("p.txt", "Replace the greeting.\n");
            l.write(".zodchi/facts.md", "The greeting lives in app/greet.js.\n");
            let out = start(&l, "chosen", &PROVIDER, Some("bad key"));
            let job = l.job("chosen");
            assert!(job.join("job.json").is_file(), "{}", out.stderr);
            let done = json_file(job.join("final.json"));
            assert_eq!(done["provider"], "deepseek");
            assert_eq!(done["model"], "deepseek-flash");
            let error = failed(&done);
            assert_eq!(error, format!("{BAD_KEY}. {UNASKED}"));
            assert_eq!(out.code, 2);
            assert!(out.stderr.contains(&error), "{}", out.stderr);
            let stored = json_file(job.join("request.json")).to_string();
            assert!(stored.contains("\"provider\":\"deepseek\""));
            assert!(!stored.contains("bad key"));
            let refused = [
                vec!["--provider", "deepseek"],
                vec!["--provider", "deepseek", "--model", "deepseek-v4-pro"],
                vec!["--provider", "deepseek", "--model", "deepseek-chat"],
                vec!["--provider", "deepseek", "--model", "sonnet"],
                vec!["--provider", "deepseek", "--model", "DeepSeek-Flash"],
                vec!["--model", "deepseek-flash"],
                vec!["--provider", "codex", "--model", "deepseek-flash"],
                vec!["--provider", "claude", "--model", "deepseek-flash"],
            ];
            for (i, extra) in refused.iter().enumerate() {
                let key = format!("refused-{i}");
                let out = start(&l, &key, extra, Some("bad key"));
                out.fail();
                assert!(out.stderr.contains(REFUSED), "{extra:?}: {}", out.stderr);
                assert!(!l.job(&key).join("job.json").exists(), "{key} got a job");
            }
            let input = json!({"provider":"deepseek","model":"deepseek-flash","effort":"none",
                "prompt":"prompt","timeout_ms":20000});
            let out = l.launch(&mut l.gw(&["once"]), input.to_string().as_bytes());
            assert_eq!(out.code, 2);
            assert_eq!(out.json(), json!({"ok":false,"error":"invalid_request"}));
        },
    );

    scenario(
        "deepseek serves one text role that names a patch schema",
        &[649],
        || {
            let l = Lab::new();
            l.write("p.txt", "Replace the greeting.\n");
            let cases: [(&str, Change, &str); 4] = [
                (
                    "schema",
                    |patch| {
                        patch.as_object_mut().unwrap().remove("outputSchema");
                    },
                    "outputSchema",
                ),
                ("ultra", |patch| patch["effort"] = json!("ultra"), "ultra"),
                (
                    "web",
                    |patch| patch["webSearch"] = json!(true),
                    "web search",
                ),
                ("image", |patch| patch["kind"] = json!("image"), REFUSED),
            ];
            for (name, change, expected) in cases {
                let mut patch = role();
                change(&mut patch);
                put(l.path(".zodchi/roles/patch.json"), patch.to_string());
                let out = start(&l, name, &PROVIDER, Some("bad key"));
                out.fail();
                assert!(out.stderr.contains(expected), "{name}: {}", out.stderr);
                assert!(!l.job(name).join("job.json").exists(), "{name} got a job");
            }
            put(l.path(".zodchi/roles/patch.json"), role().to_string());
            for (name, more, expected) in [
                ("paid", vec!["--paid"], "--paid is only for decisions roles"),
                ("effort", vec!["--effort", "ultra"], "ultra"),
                (
                    "picture",
                    vec!["--image", "absent.png"],
                    "deepseek takes no images",
                ),
            ] {
                let mut extra = PROVIDER.to_vec();
                extra.extend(more);
                let out = start(&l, name, &extra, Some("bad key"));
                out.fail();
                assert!(out.stderr.contains(expected), "{name}: {}", out.stderr);
                assert!(!l.job(name).join("job.json").exists(), "{name} got a job");
            }
        },
    );

    scenario(
        "deepseek call carries the stored request to the official endpoint",
        &[650],
        || {
            let (l, request) = stored();
            assert_eq!(
                request["role"]["instructions"],
                "Change only what the request names.\n\nThe greeting lives in app/greet.js."
            );
            let mut answer = completion(json!(PATCH), "stop");
            answer["usage"] = usage();
            let done = ask(&l, "patch", &request, &wire(answer));
            succeeded(&done);
            assert_eq!(done["result"]["text"], PATCH);
            assert_eq!(
                done["result"]["data"],
                json!({"edits":[{"file":"app/greet.js","old":"'hello'","new":"'hi'"}]})
            );
            assert_eq!(done["actualModels"], json!(["deepseek-flash"]));
            assert_eq!(calls(&l), 1);
            let text = l.read("config.txt");
            let key = fake_deepseek(1);
            assert_eq!(text.lines().count(), 10);
            assert_eq!(text.lines().filter(|line| line.contains(&key)).count(), 1);
            assert!(has(
                &l,
                "url = \"https://api.deepseek.com/chat/completions\"\n"
            ));
            assert!(has(
                &l,
                &format!("header = \"authorization: Bearer {key}\"\n")
            ));
            assert!(has(&l, "header = \"content-type: application/json\"\n"));
            assert!(has(&l, "max-time = 60\n"));
            assert!(!text.contains("api.openai.com") && !text.contains(&fake_key(1)));
            assert_eq!(l.read("inherited.txt"), "");
            let names: Vec<String> =
                serde_json::from_value(json_file(l.path("transport.env"))).unwrap();
            assert!(!names
                .iter()
                .any(|name| name.contains("KEY") || name.contains("TOKEN")));
            let body = request_body(&l);
            assert_eq!(body.as_object().unwrap().len(), 5);
            assert_eq!(body["model"], "deepseek-flash");
            assert_eq!(body["response_format"], json!({"type": "json_object"}));
            assert_eq!(body["reasoning_effort"], "none");
            assert_eq!(body["stream"], false);
            let messages = body["messages"].as_array().unwrap();
            assert_eq!(messages.len(), 2);
            assert_eq!(messages[0]["role"], "system");
            let system = messages[0]["content"].as_str().unwrap();
            assert!(system.starts_with("You answer one request using the text provided."));
            assert!(system.ends_with(
                "\n\nChange only what the request names.\n\nThe greeting lives in app/greet.js."
            ));
            assert_eq!(messages[1]["role"], "user");
            let user = messages[1]["content"].as_str().unwrap();
            assert!(
                user.starts_with("Replace the greeting.\n")
                    && user.contains("\n# The answer\n\nAnswer with one JSON object"),
                "{user}"
            );
            assert!(user.contains("\"edits\"") && user.ends_with("}\n"));
            let mut keen = request.clone();
            keen["role"]["effort"] = json!("high");
            succeeded(&ask(
                &l,
                "keen",
                &keen,
                &wire(completion(json!(PATCH), "stop")),
            ));
            assert_eq!(request_body(&l)["reasoning_effort"], "high");
            assert!(!l.dir.join("answer.args").exists(), "Claude was asked");
        },
    );

    scenario(
        "deepseek key comes from its own store entry or DEEPSEEK_API_KEY",
        &[651],
        || {
            let (l, request) = stored();
            let answer = wire(completion(json!(PATCH), "stop"));
            let (key, vault) = (fake_deepseek(1), fake_deepseek(2));
            let done = ask_with(
                &l,
                "vault",
                &request,
                json!({"wire": answer, "vault": vault}),
                Some(&key),
            );
            succeeded(&done);
            let text = l.read("config.txt");
            assert_eq!(text.lines().filter(|line| line.contains(&vault)).count(), 1);
            assert!(!text.contains(&key), "the environment key reached the call");
            assert_eq!(
                l.read("service.txt"),
                format!(
                    "zodchi-deepseek-{}",
                    sha(l.store.canonicalize().unwrap().to_string_lossy().as_bytes())
                )
            );
            let done = ask_with(&l, "env", &request, json!({"wire": answer}), Some(&key));
            succeeded(&done);
            assert!(has(&l, &format!("authorization: Bearer {key}")));
            assert!(!l.read("config.txt").contains(&vault));
            let before = calls(&l);
            let error = failed(&ask_with(
                &l,
                "none",
                &request,
                json!({"wire": answer}),
                None,
            ));
            assert_eq!(error, format!("{NO_KEY}. {UNASKED}"));
            assert_eq!(calls(&l), before, "asked without a key");
            for (i, bad) in ["", " ", "line\nbreak"].into_iter().enumerate() {
                let error = failed(&ask_with(
                    &l,
                    &format!("unset-{i}"),
                    &request,
                    json!({"wire": answer}),
                    Some(bad),
                ));
                assert_eq!(error, format!("{NO_KEY}. {UNASKED}"));
                assert_eq!(calls(&l), before, "asked without a usable key");
            }
            let long = "k".repeat(513);
            let foreign = "ключ-000000000000000000000000000000";
            for (i, bad) in ["two parts", foreign, long.as_str()]
                .into_iter()
                .enumerate()
            {
                let error = failed(&ask_with(
                    &l,
                    &format!("bad-{i}"),
                    &request,
                    json!({"wire": answer}),
                    Some(bad),
                ));
                assert_eq!(error, format!("{BAD_KEY}. {UNASKED}"));
                assert!(!error.contains(bad), "the key is shown: {error}");
                assert_eq!(calls(&l), before, "asked with a malformed key");
            }
        },
    );

    scenario(
        "deepseek answer is checked locally against the patch schema",
        &[652],
        || {
            let (l, request) = stored();
            l.write("app/greet.js", GREETING);
            let marker = r#"{"edits":[{"file":"private-marker","old":"x","new":"y"}]}"#;
            let cases = [
                ("empty", completion(json!(""), "stop")),
                ("spaces", completion(json!("  \n\t "), "stop")),
                ("broken", completion(json!("not json"), "stop")),
                ("bare", completion(json!("{}"), "stop")),
                ("string", completion(json!(r#"{"edits":"x"}"#), "stop")),
                (
                    "half",
                    completion(json!(r#"{"edits":[{"file":"a","old":"b"}]}"#), "stop"),
                ),
                (
                    "number",
                    completion(
                        json!(r#"{"edits":[{"file":1,"old":"b","new":"c"}]}"#),
                        "stop",
                    ),
                ),
                ("cut off", completion(json!(marker), "length")),
                ("filtered", completion(json!(marker), "content_filter")),
                ("aborted", completion(json!(marker), "aborted")),
                ("unfinished", completion(json!(marker), "")),
                ("no text", completion(Value::Null, "stop")),
            ];
            let mut no_model = completion(json!(marker), "stop");
            no_model.as_object_mut().unwrap().remove("model");
            let mut no_choice = completion(json!(marker), "stop");
            no_choice["choices"] = json!([]);
            let answers: Vec<Value> = cases
                .iter()
                .map(|(_, answer)| answer.clone())
                .chain([no_model, no_choice])
                .collect();
            for (i, answer) in answers.into_iter().enumerate() {
                let before = calls(&l);
                let error = failed(&ask(&l, &format!("off-{i}"), &request, &wire(answer)));
                assert!(error.contains("charged"), "{i}: {error}");
                assert_eq!(calls(&l), before + 1, "{i}: asked again");
                assert!(!error.contains("private-marker"), "{i}: {error}");
            }
            for (i, text) in ["not json", "[]", "{}"].into_iter().enumerate() {
                let error = failed(&ask(
                    &l,
                    &format!("raw-{i}"),
                    &request,
                    &format!("{text}\n200"),
                ));
                assert!(error.contains("charged"), "{text}: {error}");
            }
            assert!(!l.dir.join("answer.args").exists(), "Claude was asked");
            assert_eq!(l.read("app/greet.js"), GREETING);
        },
    );

    scenario(
        "deepseek tokens are the counters the API returned, or null",
        &[653],
        || {
            let (l, request) = stored();
            let nulls = json!({"inputTokens":null,"outputTokens":null,
                "cachedInputTokens":null,"cacheCreationInputTokens":null});
            let mut answer = completion(json!(PATCH), "stop");
            answer["model"] = json!("DeepSeek-V4.1-Flash-1214");
            answer["usage"] = usage();
            let done = ask(&l, "full", &request, &wire(answer));
            succeeded(&done);
            assert_eq!(
                done["tokens"],
                json!({"inputTokens":120,"outputTokens":7,"cachedInputTokens":100,
                    "cacheCreationInputTokens":null})
            );
            assert_eq!(done["actualModels"], json!(["DeepSeek-V4.1-Flash-1214"]));
            let done = ask(
                &l,
                "absent",
                &request,
                &wire(completion(json!(PATCH), "stop")),
            );
            succeeded(&done);
            assert_eq!(done["tokens"], nulls);
            assert_eq!(done["actualModels"], json!(["deepseek-flash"]));
            let cases = [
                (json!(null), nulls.clone()),
                (
                    json!({"prompt_tokens":12,"completion_tokens":3}),
                    json!({"inputTokens":12,"outputTokens":3,"cachedInputTokens":null,
                        "cacheCreationInputTokens":null}),
                ),
                (
                    json!({"prompt_tokens":12,"completion_tokens":3,"prompt_cache_hit_tokens":0}),
                    json!({"inputTokens":12,"outputTokens":3,"cachedInputTokens":0,
                        "cacheCreationInputTokens":null}),
                ),
            ];
            for (i, (usage, tokens)) in cases.into_iter().enumerate() {
                let mut answer = completion(json!(PATCH), "stop");
                answer["usage"] = usage;
                let done = ask(&l, &format!("part-{i}"), &request, &wire(answer));
                succeeded(&done);
                assert_eq!(done["tokens"], tokens);
            }
            let before = calls(&l);
            let broken = [
                json!("x"),
                json!([]),
                json!({"prompt_tokens":"120"}),
                json!({"completion_tokens":-1}),
                json!({"prompt_cache_hit_tokens":1.5}),
            ];
            for (i, usage) in broken.into_iter().enumerate() {
                let mut answer = completion(json!(PATCH), "stop");
                answer["usage"] = usage;
                let error = failed(&ask(&l, &format!("usage-{i}"), &request, &wire(answer)));
                assert!(
                    error.contains("its usage") && error.contains("charged"),
                    "{error}"
                );
                assert_eq!(calls(&l), before + i + 1);
            }
        },
    );

    scenario(
        "deepseek HTTP errors fail the job without the key or another provider",
        &[654],
        || {
            let (l, request) = stored();
            let key = fake_deepseek(1);
            for (i, status) in [401, 402, 429, 500].into_iter().enumerate() {
                let said = json!({"error": {"message": format!("bad {key} and private-marker")}});
                let done = ask_with(
                    &l,
                    &format!("http-{i}"),
                    &request,
                    json!({"wire": format!("{said}\n{status}")}),
                    Some(&key),
                );
                let error = failed(&done);
                assert!(error.contains(&format!("answered {status}")), "{error}");
                assert!(error.contains("Its message is not kept"), "{error}");
                assert!(
                    !error.contains(&key)
                        && !error.contains("private-marker")
                        && !error.contains("bad "),
                    "{error}"
                );
            }
            let silent = failed(&ask_with(
                &l,
                "silent",
                &request,
                json!({"wire": "\n503"}),
                Some(&key),
            ));
            assert!(silent.contains("answered 503"), "{silent}");
            let lost = failed(&ask_with(
                &l,
                "lost",
                &request,
                json!({"wire": "no status here"}),
                Some(&key),
            ));
            assert!(
                lost.contains("no HTTP status") && lost.contains("unknown"),
                "{lost}"
            );
            assert_eq!(calls(&l), 6);
            assert!(!l.dir.join("answer.args").exists(), "Claude was asked");
        },
    );

    scenario(
        "deepseek timeout is one attempt of unknown charge",
        &[655],
        || {
            let (l, request) = stored();
            let mut short = request.clone();
            short["role"]["timeoutMin"] = json!(0.02);
            let hung = failed(&ask_with(
                &l,
                "hang",
                &short,
                json!({"wire": "", "hang": 1200}),
                Some(&fake_deepseek(1)),
            ));
            assert!(
                hung.contains("curl ended without an answer") && hung.contains("unknown"),
                "{hung}"
            );
            assert_eq!(calls(&l), 1, "asked again after a timeout");
            assert!(has(&l, "max-time = 1\n"));
            let limits = [
                (None, 1800),
                (Some(json!(1)), 60),
                (Some(json!(60)), 3600),
                (Some(json!(0.5)), 30),
            ];
            for (i, (minutes, seconds)) in limits.into_iter().enumerate() {
                let mut request = request.clone();
                match minutes {
                    Some(minutes) => request["role"]["timeoutMin"] = minutes,
                    None => {
                        request["role"]
                            .as_object_mut()
                            .unwrap()
                            .remove("timeoutMin");
                    }
                }
                let answer = wire(completion(json!(PATCH), "stop"));
                succeeded(&ask(&l, &format!("time-{i}"), &request, &answer));
                assert!(has(&l, &format!("max-time = {seconds}\n")));
            }
            let mut zero = request.clone();
            zero["role"]["timeoutMin"] = json!(0);
            let before = calls(&l);
            let error = failed(&ask(
                &l,
                "zero",
                &zero,
                &wire(completion(json!(PATCH), "stop")),
            ));
            assert!(
                error.contains("timeoutMin is out of range") && error.contains(UNASKED),
                "{error}"
            );
            assert_eq!(calls(&l), before, "asked without a time limit");
        },
    );

    scenario(
        "keys stay with the provider that pays with them",
        &[656],
        || {
            let l = Lab::new();
            l.write(
                "q.json",
                r#"[{"type":"predicate","name":"ok","instructions":"Is it offline?"}]"#,
            );
            l.write("p.txt", "Which?\n");
            let mut c = l.gw(&[
                "run",
                "--context",
                ".",
                "--key",
                "paid",
                "--role",
                "decisions",
                "--questions",
                "q.json",
                "--prompt",
                "p.txt",
                "--paid",
                "--wait-sec",
                "20",
            ]);
            c.env("ZODCHI_TEST_PRIVATE_ROOT", l.tools.clone())
                .env("OPENAI_API_KEY", "bad key");
            let out = l.launch(&mut c, &[]);
            assert_eq!(out.code, 2, "{}", out.stderr);
            let error = failed(&json_file(l.job("paid").join("final.json")));
            assert!(
                error.contains("does not have the form of an OpenAI secret key"),
                "{error}"
            );
            assert!(
                error.ends_with("The Decisions API was not asked and nothing was spent."),
                "{error}"
            );

            let l = Lab::gateway();
            l.write("p.txt", "prompt\n");
            let mut c = l.gw(&[
                "run",
                "--context",
                ".",
                "--key",
                "claude",
                "--role",
                "text",
                "--provider",
                "claude",
                "--model",
                "sonnet",
                "--effort",
                "medium",
                "--prompt",
                "p.txt",
                "--wait-sec",
                "20",
            ]);
            c.env("DEEPSEEK_API_KEY", "deepseek-marker");
            let out = l.launch(&mut c, &[]);
            out.ok();
            assert_eq!(out.json()["status"], "succeeded", "{}", out.stdout);
            let names: Vec<String> =
                serde_json::from_value(json_file(l.dir.join("answer.env"))).unwrap();
            assert!(!names.iter().any(|name| name == "DEEPSEEK_API_KEY"));

            let l = Lab::gateway();
            l.queue("cross", &decisions());
            let mut c = l.work_cmd("cross", true);
            c.env_remove("OPENAI_API_KEY")
                .env("DEEPSEEK_API_KEY", "deepseek-marker");
            l.launch(&mut c, &[]).ok();
            let error = failed(&json_file(l.job("cross").join("final.json")));
            assert!(error.contains("OPENAI_API_KEY is not set"), "{error}");
            assert_eq!(calls(&l), 0, "Decisions were asked with a foreign key");
        },
    );
}
