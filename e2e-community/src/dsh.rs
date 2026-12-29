use crate::Case;
use zodchi_provider_dsh::{decode_turn, Refusal, Selection};

const POSITIVE: &str = include_str!("../fixtures/dsh/positive.jsonl");
const NEGATIVE: &str = include_str!("../fixtures/dsh/negative.jsonl");
const SESSION: &str = "fixture-only-9b0d99089c214a5ab94f5549dfe94ec2";
const NEGATIVE_SESSION: &str = "fixture-only-a9ecd50119f043b1b7b858faa3976333";

pub const CASES: &[Case] = &[
    ("dsh-real-sdk-replay-no-tools", positive),
    ("dsh-real-sdk-replay-tool-refusal", negative),
    ("dsh-route-validation", route),
    ("dsh-incomplete-and-invalid", incomplete),
];

fn selection(session: &str) -> Selection<'_> {
    Selection {
        session,
        provider: "dsh-synthetic",
        model: "fixture-model",
    }
}
fn positive() {
    let obs = decode_turn(POSITIVE, selection(SESSION)).unwrap();
    assert_eq!(obs.text, r#"{"edits":[],"files":[]}"#);
    assert_eq!(obs.usage.input, Some(24));
    assert_eq!(obs.usage.output, Some(8));
    assert_eq!(obs.usage.cached, Some(2));
    assert_eq!(obs.usage.cache_write, None);
    assert_eq!(obs.served_model, None);
    assert_eq!(obs.selected_provider, "dsh-synthetic");
}
fn negative() {
    assert_eq!(
        decode_turn(NEGATIVE, selection(NEGATIVE_SESSION)),
        Err(Refusal::Unsafe)
    );
}
fn route() {
    assert_eq!(
        decode_turn(POSITIVE, selection("wrong")),
        Err(Refusal::Route)
    );
    let wrong = Selection {
        model: "wrong",
        ..selection(SESSION)
    };
    assert_eq!(decode_turn(POSITIVE, wrong), Err(Refusal::Route));
}
fn incomplete() {
    for changed in [
        POSITIVE.lines().take(19).collect::<Vec<_>>().join("\n"),
        POSITIVE.replace(r#""seq":12"#, r#""seq":11"#),
        POSITIVE.replace(r#""inputTokens":24"#, r#""inputTokens":"unknown""#),
        POSITIVE.replace(r#""blockType":"text""#, r#""blockType":"tool-call""#),
        POSITIVE.replace(r#""kind":"completed""#, r#""kind":"aborted""#),
        POSITIVE.replace(r#""block-end","index":0"#, r#""block-end","index":1"#),
        POSITIVE.replace(r#""kind":"fallback""#, r#""kind":"model""#),
        POSITIVE.replace(
            r#""system":"Return synthetic JSON. No tools or workspace access.""#,
            r#""system":"synthetic","tools":[{}]"#,
        ),
        POSITIVE.replace(r#""jsonrpc":"2.0""#, r#""jsonrpc":"2.0","jsonrpc":"2.0""#),
    ] {
        assert!(decode_turn(&changed, selection(SESSION)).is_err());
    }
}
