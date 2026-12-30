#![forbid(unsafe_code)]
// The shared contract returns failures by value.
#![allow(clippy::result_large_err)]

mod find;
mod launch;
mod message;
mod response;
mod talk;

use std::io;
use zodchi_contract::{Failure, FailureKind as K, Spent};

pub use find::find;
pub use launch::{
    api_model_name, arguments, console_api, environment, session, subscription, zai_api,
    zai_model_name,
};
pub use talk::client;

const LINE_LIMIT: usize = 33_554_432;
const TOTAL_LIMIT: usize = 268_435_456;

pub trait Wire {
    fn send(&mut self, line: &[u8]) -> io::Result<()>;
    fn line(&mut self, limit: usize) -> io::Result<Option<Vec<u8>>>;
}

impl Wire for zodchi_proc::Talk<'_> {
    fn send(&mut self, line: &[u8]) -> io::Result<()> {
        zodchi_proc::Talk::send(self, line)
    }

    fn line(&mut self, limit: usize) -> io::Result<Option<Vec<u8>>> {
        zodchi_proc::Talk::line(self, limit)
    }
}

fn failure(kind: K) -> Failure {
    let (reason, next) = match kind {
        K::Missing => (
            "The native Claude executable was not found.",
            "Install Claude Code or specify its absolute executable path.",
        ),
        K::Auth => (
            "Claude did not confirm the required subscription.",
            "Sign in to Claude Code with a Claude.ai subscription.",
        ),
        K::Limited => (
            "Claude rejected the request because of a usage limit.",
            "Check the subscription limits before requesting another turn.",
        ),
        K::Safety => (
            "Claude declined the request for safety reasons.",
            "Review the request and its safety constraints.",
        ),
        K::Unsupported => (
            "The request exceeds Claude limits or is incompatible with this conversation.",
            "Check the request size, options and conversation settings.",
        ),
        K::Timeout => (
            "The Claude operation exceeded its time limit.",
            "Check the connection and the configured time limit.",
        ),
        K::Cancelled => (
            "The Claude operation was cancelled.",
            "Start a new conversation when ready.",
        ),
        K::Interrupted => (
            "The Claude executable could not be accessed or started.",
            "Check the executable path, permissions and working directory.",
        ),
        K::Closed => (
            "The Claude conversation is closed.",
            "Check Claude Code before starting a new conversation.",
        ),
        K::Protocol => (
            "Claude returned invalid or oversized stream data.",
            "Check the Claude Code version and the requested output format.",
        ),
        K::Refused => (
            "Claude did not complete the requested turn.",
            "Review the request and the Claude Code configuration.",
        ),
        K::Image => (
            "Claude could not accept the image.",
            "Check the image format and size.",
        ),
    };
    Failure {
        kind,
        place: "claude".into(),
        reason: reason.into(),
        next: next.into(),
        spent: Spent::No,
        usage: None,
    }
}

fn api_failure(kind: K, route: &str) -> Failure {
    let mut refused = failure(kind);
    refused.place = route.into();
    if kind == K::Auth {
        if route == "claude-zai" {
            refused.reason = "This status affirmatively names a credential of another route, so the isolated Z.AI profile refuses it.".into();
            refused.next = "Select this route only from a profile that satisfies its supported contract. No fallback was attempted.".into();
        } else {
            refused.reason =
                "Claude Code did not confirm the requested Console API-key authorization.".into();
            refused.next = "Use an explicitly authorized Console API-key profile in Claude Code and check its login status. No fallback was attempted.".into();
        }
    }
    if kind == K::Protocol {
        refused.reason = "Claude Code did not provide the required API-key and exact model evidence for this turn.".into();
        refused.next =
            "Check Claude Code's native stream evidence and billing before starting another run."
                .into();
    }
    if kind == K::Unsupported && route == "claude-zai" {
        refused.reason = "This route is fail closed: no documented auth status state confirms the key issuer, and no pre-send guarantee excludes other credentials or endpoint overrides, so a managed settings entry could still retarget the fixed endpoint.".into();
        refused.next = "The minimal supported contract is a technically verifiable provider-specific credential binding plus a pre-send guarantee that the isolated profile names no other credential or override. Until such facts are confirmable, nothing is sent. No fallback was attempted.".into();
    }
    refused
}
