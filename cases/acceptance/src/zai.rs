//! The explicit third party route (`provider: "zai"`, the documented Z.AI Coding Plan route):
//! a third party auth guard, model evidence that never comes from the alias, and the expected
//! model demand. The first party claude route keeps its own guard and envelope.
use crate::lab::gateway_client::*;
use crate::lab::*;
use serde_json::{json, Value};

fn answer(l: &Lab, content: impl AsRef<[u8]>) {
    put(l.dir.join("answer.reply"), content);
}

fn routed() -> Value {
    let mut request = claude();
    request["provider"] = json!("zai");
    request
}

fn with_model_usage(l: &Lab, usage: Value) {
    let mut result = success("OK");
    result["modelUsage"] = usage;
    answer(&l, result.to_string());
}

pub fn run() {
    scenario(
        "zai accepts only a third party sign in and the first party guard holds",
        &[494],
        || {
            let good = Lab::gateway();
            put(
                good.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            let done = good.perform("zai-good", &routed());
            assert_eq!(done["status"], "succeeded", "{done}");
            assert!(good.dir.join("auth.args").exists());
            assert!(good.dir.join("answer.args").exists());

            let refusals = [
                r#"{"loggedIn":true,"authMethod":"claude.ai"}"#,
                r#"{"loggedIn":true,"apiProvider":"firstParty"}"#,
                r#"{"loggedIn":false,"apiProvider":"thirdParty"}"#,
                r#"{"authMethod":"api_key"}"#,
                "",
            ];
            for (n, auth) in refusals.iter().enumerate() {
                let l = Lab::gateway();
                put(l.dir.join("auth.reply"), *auth);
                let done = l.perform(&format!("zai-refused-{n}"), &routed());
                assert_eq!(done["status"], "failed", "{done}");
                assert_eq!(done["error"], "auth_required");
                assert!(!l.dir.join("answer.args").exists());
            }

            // The same third party sign in on the claude route stays refused.
            let claude_route = Lab::gateway();
            put(
                claude_route.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            let done = claude_route.perform("claude-third-party", &claude());
            assert_eq!(done["status"], "failed", "{done}");
            assert_eq!(done["error"], "auth_required");
            assert!(!claude_route.dir.join("answer.args").exists());
        },
    );

    scenario(
        "zai reports model evidence only and never the alias",
        &[495],
        || {
            let proven = Lab::gateway();
            put(
                proven.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            with_model_usage(&proven, json!({"glm-4.7": {}}));
            let done = proven.perform("zai-proven", &routed());
            assert_eq!(done["status"], "succeeded", "{done}");
            assert_eq!(done["actualModels"], json!(["glm-4.7"]));
            assert_eq!(done["modelUnconfirmed"], json!(false));

            for (key, usage) in [
                ("zai-absent", Value::Null),
                (
                    "zai-ambiguous",
                    json!({"glm-4.7": {}, "claude-sonnet-4-5": {}}),
                ),
            ] {
                let l = Lab::gateway();
                put(
                    l.dir.join("auth.reply"),
                    r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
                );
                if !usage.is_null() {
                    with_model_usage(&l, usage);
                }
                let done = l.perform(key, &routed());
                assert_eq!(done["status"], "succeeded", "{done}");
                assert_eq!(done["actualModels"], json!([]), "{done}");
                assert_eq!(done["modelUnconfirmed"], json!(true), "{done}");
            }
        },
    );

    scenario(
        "zai expected model turns evidence into a demand",
        &[496],
        || {
            let mut demand = routed();
            demand["role"]["expectedModel"] = json!("glm-4.7");

            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            with_model_usage(&l, json!({"glm-4.7": {}}));
            let done = l.perform("zai-demand-met", &demand);
            assert_eq!(done["status"], "succeeded", "{done}");
            assert_eq!(done["actualModels"], json!(["glm-4.7"]));
            assert_eq!(done["modelUnconfirmed"], json!(false));

            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            with_model_usage(&l, json!({"claude-sonnet-4-5": {}}));
            let done = l.perform("zai-demand-mismatch", &demand);
            assert_eq!(done["status"], "failed", "{done}");
            let error = done["error"].as_str().unwrap_or("");
            assert!(
                error.contains("claude-sonnet-4-5") && error.contains("glm-4.7"),
                "{done}"
            );

            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            let done = l.perform("zai-demand-absent", &demand);
            assert_eq!(done["status"], "failed", "{done}");
            assert!(
                done["error"]
                    .as_str()
                    .unwrap_or("")
                    .contains("stays unconfirmed"),
                "{done}"
            );

            for (n, malformed) in [json!(7), json!({"model": "glm-4.7"}), json!("")]
                .iter()
                .enumerate()
            {
                let l = Lab::gateway();
                let mut bad = routed();
                bad["role"]["expectedModel"] = malformed.clone();
                let done = l.perform(&format!("zai-demand-malformed-{n}"), &bad);
                assert_eq!(done["status"], "failed", "{done}");
                assert!(
                    done["error"]
                        .as_str()
                        .unwrap_or("")
                        .contains("expectedModel must be a non-empty string"),
                    "{done}"
                );
                assert!(!l.dir.join("auth.args").exists());
            }
        },
    );

    scenario(
        "zai pins the documented mapping for the expected model",
        &[497],
        || {
            let mut demand = routed();
            demand["role"]["expectedModel"] = json!("glm-4.7");
            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            with_model_usage(&l, json!({"glm-4.7": {}}));
            let done = l.perform("zai-mapping-sonnet", &demand);
            assert_eq!(done["status"], "succeeded", "{done}");
            let settings = json_file(l.job("zai-mapping-sonnet").join("settings.json"));
            assert_eq!(
                settings["env"]["ANTHROPIC_DEFAULT_SONNET_MODEL"],
                json!("glm-4.7")
            );
            assert!(
                settings["env"].as_object().unwrap().len() == 1,
                "{settings}"
            );
            assert_eq!(settings["disableAllHooks"], json!(true));

            let mut opus = routed();
            opus["role"]["model"] = json!("opus");
            opus["role"]["expectedModel"] = json!("glm-4.7");
            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            with_model_usage(&l, json!({"glm-4.7": {}}));
            let done = l.perform("zai-mapping-opus", &opus);
            assert_eq!(done["status"], "succeeded", "{done}");
            let settings = json_file(l.job("zai-mapping-opus").join("settings.json"));
            assert_eq!(
                settings["env"]["ANTHROPIC_DEFAULT_OPUS_MODEL"],
                json!("glm-4.7")
            );
            assert!(
                settings["env"].as_object().unwrap().len() == 1,
                "{settings}"
            );

            let mut haiku = routed();
            haiku["role"]["model"] = json!("haiku");
            haiku["role"]["expectedModel"] = json!("glm-4.7");
            let l = Lab::gateway();
            put(
                l.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            let done = l.perform("zai-mapping-haiku", &haiku);
            assert_eq!(done["status"], "failed", "{done}");
            assert!(
                done["error"]
                    .as_str()
                    .unwrap_or("")
                    .contains("no documented Z.AI mapping"),
                "{done}"
            );
            assert!(!l.dir.join("auth.args").exists());

            let plain = Lab::gateway();
            put(
                plain.dir.join("auth.reply"),
                r#"{"loggedIn":true,"apiProvider":"thirdParty"}"#,
            );
            let done = plain.perform("zai-mapping-none", &routed());
            assert_eq!(done["status"], "succeeded", "{done}");
            let settings = json_file(plain.job("zai-mapping-none").join("settings.json"));
            assert!(settings.get("env").is_none(), "{settings}");

            let claude_route = Lab::gateway();
            let done = claude_route.perform("claude-mapping-none", &claude());
            assert_eq!(done["status"], "succeeded", "{done}");
            let settings = json_file(
                claude_route
                    .job("claude-mapping-none")
                    .join("settings.json"),
            );
            assert!(settings.get("env").is_none(), "{settings}");
        },
    );
}
