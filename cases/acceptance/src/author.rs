//! A multi-file author answer: the strict-JSON refusal and its corrected control.
use crate::lab::*;
use serde_json::{json, Value};

// The reduced fixture of the recorded malformed run: one extra closing brace
// before the comma between the two edits. A strict parser must reject it.
const BAD: &str = r#"{"edits":[{"file":"app/greet.js","old":"'hello'","new":"'hi'"}},{"file":"app/other.js","old":"export const unused = 'UNUSED_OTHER_MARKER';","new":"export const unused = 2;"}]}"#;
const GOOD: &str = r#"{"edits":[{"file":"app/greet.js","old":"'hello'","new":"'hi'"},{"file":"app/other.js","old":"export const unused = 'UNUSED_OTHER_MARKER';","new":"export const unused = 2;"}]}"#;
const STRICT: &str = "gateway answer is not strict JSON";

fn snap(l: &Lab) -> (String, String, String, String) {
    (
        l.head(),
        l.git(&["status", "--porcelain", "--untracked-files=all"]),
        l.read("app/greet.js"),
        l.read("app/other.js"),
    )
}

fn answer(l: &Lab, raw: &str) -> Out {
    l.replies("author", &[Value::String(raw.to_owned())]);
    let goal = l.dir.join("goal.txt");
    put(&goal, "change both sources\n");
    l.launch(
        &mut l.project_cmd(&["run", "profiles/ok.json", goal.to_str().unwrap()]),
        &[],
    )
}

fn receipt(out: &Out) -> Value {
    serde_json::from_str(out.stdout.lines().next().expect("receipt")).expect("receipt JSON")
}

pub fn run() {
    scenario(
        "author: a malformed multi-file answer is refused before any edit",
        &[658],
        || {
            let l = Lab::greeting("valid");
            let before = snap(&l);
            let out = answer(&l, BAD);
            out.fail();
            assert_eq!(snap(&l), before);
            assert_eq!(out.stderr.trim(), STRICT, "{}", out.stderr);
            let row = receipt(&out);
            assert_eq!(row["ok"], false);
            assert_eq!(row["phase"], "propose");
            assert_eq!(row["failure"], "propose");
            assert_eq!(row["files"], json!([]));
            assert_eq!(row["checks"], json!([]));
            assert_eq!(l.calls(), ["author"], "no hidden retry");
        },
    );

    scenario(
        "author: the corrected multi-file answer parses and applies",
        &[659],
        || {
            let l = Lab::greeting("valid");
            let before = snap(&l);
            let row = receipt(answer(&l, GOOD).ok());
            assert_eq!(row["ok"], true);
            assert_eq!(row["phase"], "done");
            assert_eq!(row["failure"], Value::Null);
            let checks = row["checks"].as_array().expect("checks");
            assert_eq!(checks.len(), 1);
            assert_eq!(checks[0]["name"], "greeting");
            assert_eq!(checks[0]["code"], 0);
            let files = row["files"].as_array().expect("files");
            assert_eq!(files.len(), 2);
            for (edit, name) in files.iter().zip(["app/greet.js", "app/other.js"]) {
                assert_eq!(edit["file"], name);
                assert_ne!(edit["before"], edit["after"]);
            }
            assert_eq!(snap(&l), before, "a dry run keeps the tree");
            assert_eq!(l.calls(), ["author"]);
        },
    );
}
