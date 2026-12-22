use crate::lab::gateway_client::*;
use crate::lab::*;
use serde_json::{json, Value};

fn text_role() -> Value {
    json!({"mode":"expert","kind":"text","model":"sonnet"})
}

fn begin(l: &Lab, key: &str, model: &str) -> Out {
    l.write("role.json", text_role().to_string());
    l.write("p.txt", "prompt");
    let mut c = l.gw(&[
        "run",
        "--context",
        ".",
        "--key",
        key,
        "--role",
        l.path("role.json").to_str().unwrap(),
        "--prompt",
        l.path("p.txt").to_str().unwrap(),
        "--provider",
        "claude",
        "--model",
        model,
        "--effort",
        "medium",
        "--wait-sec",
        "10",
    ]);
    l.launch(&mut c, &[])
}

fn refused(key: &str, model: &str) {
    let l = Lab::gateway();
    let out = begin(&l, key, model);
    out.fail();
    assert_eq!(
        out.stderr.trim(),
        "zodchi-gateway: invalid provider or missing model"
    );
    assert!(!l.job(key).join("job.json").exists(), "{key}: job created");
}

pub fn run() {
    scenario(
        "route: the chosen glm-5.3-flash is accepted and reaches the claude stub",
        &[536],
        || {
            let l = Lab::gateway();
            put(l.dir.join("answer.reply"), success("OK").to_string());
            let out = begin(&l, "routed", "glm-5.3-flash");
            out.ok();
            let done = json_file(l.job("routed").join("final.json"));
            assert_eq!(done["status"], "succeeded", "{done}");
            let args: Vec<String> =
                serde_json::from_value(json_file(l.dir.join("answer.args"))).unwrap();
            assert!(
                args.windows(2)
                    .any(|w| w[0] == "--model" && w[1] == "glm-5.3-flash"),
                "{args:?}"
            );
            // Ровно согласованное имя маршрута: близкие имена не проходят.
            refused("near", "glm-5.3");
            // Прочие не-Claude имена по-прежнему отвергаются.
            refused("foreign", "gpt-5");
        },
    );
}
