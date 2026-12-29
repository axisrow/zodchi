use crate::{
    api_failure, arguments, failure, message,
    response::{Response, Step},
    Wire, LINE_LIMIT, TOTAL_LIMIT,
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
}

pub fn client<'a>(wire: &'a mut dyn Wire, first: &'a Request) -> impl Client + 'a {
    Conversation {
        wire,
        first,
        remaining: TOTAL_LIMIT,
        started: false,
        closed: false,
        api_init: false,
    }
}

struct Turn<'a> {
    start: Instant,
    timeout: Duration,
    cancel: &'a AtomicBool,
    note: &'a mut dyn FnMut(Event),
    sent: bool,
    api: bool,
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
        let mut error = if self.api {
            api_failure(kind)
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

    /// The API-mode preflight checked the CLI's authorization summary. The
    /// subsequent native stream must independently agree about the key source
    /// and model. A requested model or init-only alias is not result evidence.
    fn api_evidence(&mut self, row: &Value, turn: &mut Turn<'_>) -> Result<(), K> {
        if !turn.api {
            return Ok(());
        }
        let expected = self.first.parts().model.as_str();
        match row.get("type").and_then(Value::as_str) {
            Some("system") if row.get("subtype").and_then(Value::as_str) == Some("init") => {
                if row.get("apiKeySource").and_then(Value::as_str) != Some("/login managed key") {
                    return Err(K::Auth);
                }
                if row.get("model").and_then(Value::as_str) != Some(expected) {
                    return Err(K::Protocol);
                }
                self.api_init = true;
            }
            Some("assistant") => {
                if !self.api_init
                    || row
                        .get("message")
                        .and_then(|message| message.get("model"))
                        .and_then(Value::as_str)
                        != Some(expected)
                {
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
                    .get(expected)
                    .and_then(Value::as_object)
                    .ok_or(K::Protocol)?;
                let input = used
                    .get("inputTokens")
                    .and_then(Value::as_u64)
                    .ok_or(K::Protocol)?;
                let output = used
                    .get("outputTokens")
                    .and_then(Value::as_u64)
                    .ok_or(K::Protocol)?;
                if !self.api_init
                    || !turn.api_assistant
                    || models.len() != 1
                    || input.saturating_add(output) == 0
                {
                    return Err(K::Protocol);
                }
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
                    if turn.api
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
        let mut turn = Turn {
            start,
            timeout: request.parts().timeout,
            cancel,
            note,
            sent: false,
            api: self.first.parts().provider == "claude-api",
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
