use crate::{
    api_failure, arguments, failure, message,
    response::{Response, Step},
    zai_wire_model, Wire, LINE_LIMIT, TOTAL_LIMIT,
};
use serde_json::Value;
use std::{
    io::ErrorKind,
    str,
    sync::atomic::{AtomicBool, Ordering},
    time::{Duration, Instant},
};
use zodchi_contract::{Answer, Client, Event, Failure, FailureKind as K, Request, Spent};

struct Conversation<'a> {
    wire: &'a mut dyn Wire,
    first: &'a Request,
    remaining: usize,
    started: bool,
    closed: bool,
    api_init: bool,
    /// Cumulative token counts already reported for the exact model of an
    /// opt-in route, so that the next result is checked by its own increment.
    api_tokens: Option<(u64, u64, u64, u64)>,
}

pub fn client<'a>(wire: &'a mut dyn Wire, first: &'a Request) -> impl Client + 'a {
    Conversation {
        wire,
        first,
        remaining: TOTAL_LIMIT,
        started: false,
        closed: false,
        api_init: false,
        api_tokens: None,
    }
}

struct Turn<'a> {
    start: Instant,
    timeout: Duration,
    cancel: &'a AtomicBool,
    note: &'a mut dyn FnMut(Event),
    sent: bool,
    route: &'a str,
    zai: bool,
    api_assistant: bool,
    response: Response,
}

impl Turn<'_> {
    fn check(&self) -> Result<(), K> {
        if self.cancel.load(Ordering::Acquire) {
            Err(K::Cancelled)
        } else if self.start.elapsed() >= self.timeout {
            Err(K::Timeout)
        } else {
            Ok(())
        }
    }

    fn notify(&mut self, event: Event) -> Result<(), K> {
        (self.note)(event);
        self.check()
    }

    fn refusal(&self, kind: K) -> Failure {
        let mut error = if self.route == "claude-api" || self.route == "claude-zai" {
            api_failure(kind, self.route)
        } else {
            failure(kind)
        };
        error.spent = if !self.sent {
            Spent::No
        } else if self.response.evidence {
            Spent::Yes
        } else {
            Spent::Unknown
        };
        error.usage = self.response.known_usage();
        error
    }
}

/// The string of a nested JSON path, if every step is present and a string.
fn nested<'a>(row: &'a Value, keys: &[&str]) -> Option<&'a str> {
    let mut value = row;
    for key in keys {
        value = value.get(key)?;
    }
    value.as_str()
}

impl Conversation<'_> {
    fn limit(&self) -> usize {
        self.remaining.min(LINE_LIMIT)
    }

    fn prepare(&self, request: &Request) -> Result<Vec<u8>, K> {
        arguments(request).map_err(|error| error.kind)?;
        let compatible = if self.started {
            request.continues(self.first).is_ok()
        } else {
            request.digest() == self.first.digest()
        };
        if !compatible {
            return Err(K::Unsupported);
        }
        message::encode(request, !self.started, self.limit())
    }

    fn receive(&mut self, turn: &Turn<'_>) -> Result<Vec<u8>, K> {
        let limit = self.limit();
        if limit == 0 {
            return Err(K::Protocol);
        }
        loop {
            turn.check()?;
            let received = self.wire.line(limit);
            turn.check()?;
            match received {
                Ok(Some(line)) => {
                    if line.len() > limit {
                        return Err(K::Protocol);
                    }
                    self.remaining = self.remaining.saturating_sub(line.len());
                    return Ok(line);
                }
                Err(e) if e.kind() == ErrorKind::WouldBlock => continue,
                Err(e) if e.kind() == ErrorKind::InvalidData => return Err(K::Protocol),
                Ok(None) | Err(_) => return Err(K::Closed),
            }
        }
    }

    /// The preflight checked the CLI's authorization summary. The subsequent
    /// native stream must independently carry the receipts of the route: the
    /// key source may not be a subscription-managed credential, the served
    /// model must be the exact requested one, a serving backend must be
    /// named, and the exact model's own counts must agree with the aggregate
    /// usage. A requested model or init-only alias is not result evidence.
    fn api_evidence(&mut self, row: &Value, turn: &mut Turn<'_>) -> Result<(), K> {
        if turn.route != "claude-api" && turn.route != "claude-zai" {
            return Ok(());
        }
        let requested = self.first.parts().model.clone();
        let expected = if turn.zai {
            zai_wire_model(&requested).to_owned()
        } else {
            requested.clone()
        };
        match row.get("type").and_then(Value::as_str) {
            Some("system") if row.get("subtype").and_then(Value::as_str) == Some("init") => {
                let source = row.get("apiKeySource").and_then(Value::as_str);
                if turn.zai {
                    // The fixed endpoint profile never runs on a
                    // subscription-managed credential; any other reported
                    // source is metadata, not issuer proof, and is not
                    // treated as one.
                    if source.is_none() || source == Some("/login managed key") {
                        return Err(K::Auth);
                    }
                } else if source != Some("/login managed key") {
                    return Err(K::Auth);
                }
                // The documented [1m] suffix is stripped before sending, so an
                // init that echoes the requested spelling is accepted beside
                // the wire spelling; anything else is not this route's model.
                let model = row.get("model").and_then(Value::as_str);
                if model != Some(expected.as_str())
                    && !(turn.zai && model == Some(requested.as_str()))
                {
                    return Err(K::Protocol);
                }
                self.api_init = true;
            }
            Some("assistant") => {
                if !self.api_init || nested(row, &["message", "model"]) != Some(expected.as_str()) {
                    return Err(K::Protocol);
                }
                turn.api_assistant = true;
            }
            Some("result") => {
                let models = row
                    .get("modelUsage")
                    .and_then(Value::as_object)
                    .ok_or(K::Protocol)?;
                let used = models
                    .get(&expected)
                    .and_then(Value::as_object)
                    .ok_or(K::Protocol)?;
                let counted = |key: &str| used.get(key).and_then(Value::as_u64).ok_or(K::Protocol);
                let input = counted("inputTokens")?;
                let output = counted("outputTokens")?;
                let cache_read = used
                    .get("cacheReadInputTokens")
                    .and_then(Value::as_u64)
                    .unwrap_or_default();
                let cache_write = used
                    .get("cacheCreationInputTokens")
                    .and_then(Value::as_u64)
                    .unwrap_or_default();
                if !self.api_init
                    || !turn.api_assistant
                    || models.len() != 1
                    || input.saturating_add(output) == 0
                {
                    return Err(K::Protocol);
                }
                if turn.zai {
                    // A result must name its serving backend. The value is
                    // recorded for the out-of-band check, not treated as
                    // proof of Z.AI serving; a blank value names no backend,
                    // and a first-party one contradicts the fixed endpoint.
                    let serving = used.get("provider").and_then(Value::as_str);
                    if serving.is_none_or(|value| value.trim().is_empty()) {
                        return Err(K::Unsupported);
                    }
                    if serving == Some("firstParty") {
                        return Err(K::Protocol);
                    }
                }
                // The aggregate usage of the turn and the exact model's own
                // increment of the cumulative modelUsage must agree; a gap
                // means the counts contradict each other.
                let top = row.get("usage").and_then(Value::as_object);
                let counter = |key: &str| top.and_then(|usage| usage.get(key));
                let (Some(top_input), Some(top_output)) = (
                    counter("input_tokens").and_then(Value::as_u64),
                    counter("output_tokens").and_then(Value::as_u64),
                ) else {
                    return Ok(());
                };
                let of = |key: &str| counter(key).and_then(Value::as_u64).unwrap_or_default();
                let past = self.api_tokens.unwrap_or_default();
                let (Some(gain), Some(spent), Some(read), Some(written)) = (
                    input.checked_sub(past.0),
                    output.checked_sub(past.1),
                    cache_read.checked_sub(past.2),
                    cache_write.checked_sub(past.3),
                ) else {
                    return Err(K::Protocol);
                };
                if gain != top_input
                    || spent != top_output
                    || read != of("cache_read_input_tokens")
                    || written != of("cache_creation_input_tokens")
                {
                    return Err(K::Protocol);
                }
                self.api_tokens = Some((input, output, cache_read, cache_write));
            }
            _ => {}
        }
        Ok(())
    }

    fn exchange(&mut self, request: &Request, turn: &mut Turn<'_>) -> Result<Answer, K> {
        turn.check()?;
        let prepared = self.prepare(request);
        turn.check()?;
        let outgoing = prepared?;
        let sent = self.wire.send(&outgoing);
        if sent.is_err() {
            turn.check()?;
            return Err(K::Closed);
        }
        self.remaining = self.remaining.saturating_sub(outgoing.len());
        drop(outgoing);
        self.started = true;
        turn.sent = true;
        turn.notify(Event::Sent)?;
        let mut accepted = false;
        loop {
            let line = self.receive(turn)?;
            if !accepted {
                accepted = true;
                turn.notify(Event::Accepted)?;
            }
            let text = str::from_utf8(&line).map_err(|_| K::Protocol)?;
            let row = zodchi_json::parse(text, LINE_LIMIT).map_err(|_| K::Protocol)?;
            drop(line);
            // Parse the result even when route evidence is missing so that
            // an already spent call is not misclassified as unpaid.
            let evidence = self.api_evidence(&row, turn);
            let step = turn
                .response
                .accept(row, request.parts().schema.is_some())?;
            evidence?;
            match step {
                Step::Progress(event) => turn.notify(event)?,
                Step::Done(text, models) => {
                    turn.check()?;
                    let strict = turn.route == "claude-api" || turn.route == "claude-zai";
                    if strict
                        && (turn.response.usage.input.is_none()
                            || turn.response.usage.output.is_none())
                    {
                        return Err(K::Protocol);
                    }
                    return Ok(Answer {
                        artifact: None,
                        text,
                        models,
                        usage: turn.response.usage,
                        fast: None,
                        elapsed: turn.start.elapsed(),
                    });
                }
            }
        }
    }
}

impl Client for Conversation<'_> {
    fn ask(
        &mut self,
        request: &Request,
        cancel: &AtomicBool,
        note: &mut dyn FnMut(Event),
    ) -> Result<Answer, Failure> {
        if request.generates_image() {
            return Err(failure(K::Unsupported));
        }
        let start = Instant::now();
        if self.closed {
            return Err(failure(K::Closed));
        }
        let first = self.first;
        let route = first.parts().provider.as_str();
        let mut turn = Turn {
            start,
            timeout: request.parts().timeout,
            cancel,
            note,
            sent: false,
            route,
            zai: route == "claude-zai",
            api_assistant: false,
            response: Response::default(),
        };
        match self.exchange(request, &mut turn) {
            Ok(answer) => Ok(answer),
            Err(kind) => {
                if kind != K::Unsupported || turn.sent {
                    self.closed = true;
                }
                Err(turn.refusal(kind))
            }
        }
    }
}
