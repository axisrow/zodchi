//! Fixture ports record requests without ever contacting an account.
use serde_json::Value;
use std::{
    fs,
    io::{self, Read, Write},
    path::{Path, PathBuf},
    process::ExitCode,
    sync::atomic::{AtomicUsize, Ordering},
    time::Duration,
};

fn fixture() -> Value {
    serde_json::from_slice(&fs::read("sandbox.json").unwrap()).unwrap()
}
pub fn credential(namespace: &str) -> Option<String> {
    fs::write("service.txt", namespace).unwrap();
    let data = fixture();
    if let Some(ms) = data["delay"].as_u64() {
        std::thread::sleep(Duration::from_millis(ms));
    }
    data["vault"].as_str().map(String::from)
}

pub fn curl() -> crate::Res<PathBuf> {
    std::env::current_exe().map_err(|_| "no worker".to_owned())
}
pub fn transport() -> ExitCode {
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input).unwrap();
    fs::write("config.txt", input).unwrap();
    fs::write(
        "inherited.txt",
        std::env::var("OPENAI_API_KEY").unwrap_or_default(),
    )
    .unwrap();
    let names: Vec<String> = std::env::vars_os()
        .filter_map(|(name, _)| name.into_string().ok())
        .collect();
    fs::write("transport.env", serde_json::to_vec(&names).unwrap()).unwrap();
    let mut calls = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open("transport.log")
        .unwrap();
    writeln!(calls, "call").unwrap();
    let reply = fixture();
    // curl leaves with 28 when max-time passes before an answer.
    if let Some(ms) = reply["hang"].as_u64() {
        std::thread::sleep(Duration::from_millis(ms));
        return ExitCode::from(28);
    }
    print!("{}", reply["wire"].as_str().unwrap_or_default());
    ExitCode::SUCCESS
}

fn trace(event: &str) {
    let mut log = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open("renames.log")
        .unwrap();
    writeln!(log, "{event}").unwrap();
}
pub fn replace(tmp: &Path, path: &Path) -> io::Result<()> {
    static CALLS: AtomicUsize = AtomicUsize::new(0);
    let data = fixture();
    if let Some(code) = data["error"].as_i64() {
        if path.ends_with("job.json") {
            let n = CALLS.fetch_add(1, Ordering::SeqCst) as u64;
            let limit = data["failures"].as_u64().unwrap_or(u64::MAX);
            if n < limit {
                trace(&format!("error {code}"));
                return Err(io::Error::from_raw_os_error(code as i32));
            }
            if n == limit {
                trace("ok");
            }
        }
    }
    fs::rename(tmp, path)
}
pub fn backoff(delay: Duration) {
    trace(&format!("wait {}", delay.as_millis()));
}
