//! Offline validation of a single-turn, no-tool DSH legacy SDK transcript.
//! Not a production client: no process, network or credentials are opened here.
use serde_json::Value;

const FRAME_LIMIT: usize = 1024 * 1024;
const TOTAL_LIMIT: usize = 8 * FRAME_LIMIT;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Refusal {
    Protocol,
    Route,
    Unsafe,
    Incomplete,
    Usage,
    Limit,
}

#[derive(Clone, Copy)]
pub struct Selection<'a> {
    pub session: &'a str,
    pub provider: &'a str,
    pub model: &'a str,
}

/// SDK accounting: uncached input and cache reads/writes are disjoint.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct Usage {
    pub input: Option<u64>,
    pub output: Option<u64>,
    pub cached: Option<u64>,
    pub cache_write: Option<u64>,
    pub reasoning: Option<u64>,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Observation {
    pub text: String,
    pub usage: Usage,
    pub selected_provider: String,
    pub selected_model: String,
    /// Legacy SDK labels the requested route, not the independently served model.
    pub served_model: Option<String>,
}

fn field<'a>(v: &'a Value, key: &str) -> Result<&'a Value, Refusal> {
    v.get(key).ok_or(Refusal::Protocol)
}

fn string<'a>(v: &'a Value, key: &str) -> Result<&'a str, Refusal> {
    field(v, key)?.as_str().ok_or(Refusal::Protocol)
}

fn number(v: &Value, key: &str) -> Result<u64, Refusal> {
    field(v, key)?.as_u64().ok_or(Refusal::Protocol)
}

fn require(condition: bool, error: Refusal) -> Result<(), Refusal> {
    if condition {
        Ok(())
    } else {
        Err(error)
    }
}

fn route(v: &Value, s: Selection<'_>) -> Result<(), Refusal> {
    require(
        string(v, "provider")? == s.provider && string(v, "model")? == s.model,
        Refusal::Route,
    )
}

fn usage(v: &Value) -> Result<Usage, Refusal> {
    fn optional(v: &Value, key: &str) -> Result<Option<u64>, Refusal> {
        v.get(key)
            .map(|x| x.as_u64().ok_or(Refusal::Usage))
            .transpose()
    }
    Ok(Usage {
        input: Some(optional(v, "inputTokens")?.ok_or(Refusal::Usage)?),
        output: Some(optional(v, "outputTokens")?.ok_or(Refusal::Usage)?),
        cached: optional(v, "cacheReadTokens")?,
        cache_write: optional(v, "cacheWriteTokens")?,
        reasoning: optional(v, "reasoningTokens")?,
    })
}

#[derive(Default)]
struct State {
    initialized: bool,
    receipt: Option<String>,
    user: Option<String>,
    running: bool,
    phase: u8,
    seq: u64,
    request: bool,
    context: bool,
    stream_usage: Option<Usage>,
    block: Option<(u64, String)>,
    next_block: u64,
    stream_finished: bool,
    stream_text: String,
    message: Option<(String, Usage)>,
    idle: bool,
    shutdown: bool,
}

impl State {
    fn response(&mut self, f: &Value) -> Result<(), Refusal> {
        require(f.get("error").is_none(), Refusal::Protocol)?;
        let response = field(f, "result")?;
        match number(f, "id")? {
            1 if !self.initialized => {
                let info = field(response, "serverInfo")?;
                require(
                    string(info, "name")? == "deepseek-harness-sdk-runtime"
                        && string(info, "version")? == "0.0.1",
                    Refusal::Protocol,
                )?;
                self.initialized = true;
            }
            2 if self.initialized && self.receipt.is_none() && !self.idle => {
                self.receipt = Some(string(response, "messageId")?.to_owned());
            }
            3 if self.idle && !self.shutdown => self.shutdown = true,
            _ => return Err(Refusal::Protocol),
        }
        Ok(())
    }

    fn chunk(&mut self, d: &Value) -> Result<(), Refusal> {
        require(
            self.phase == 2 && self.context && !self.stream_finished,
            Refusal::Protocol,
        )?;
        require(
            number(d, "turn")? == 1 && number(d, "step")? == 1,
            Refusal::Protocol,
        )?;
        let chunk = field(d, "chunk")?;
        match string(chunk, "type")? {
            "block-start" => {
                let kind = string(chunk, "blockType")?;
                require(matches!(kind, "text" | "reasoning"), Refusal::Unsafe)?;
                let index = number(chunk, "index")?;
                require(
                    self.block.is_none() && index == self.next_block && self.stream_usage.is_none(),
                    Refusal::Protocol,
                )?;
                self.block = Some((index, kind.to_owned()));
            }
            "block-delta" => {
                // Delta schema differs across SDK releases. Accept neither unverified
                // variants nor partial text; completed blocks are authoritative.
                return Err(Refusal::Protocol);
            }
            "block-end" => {
                let b = field(chunk, "block")?;
                let kind = string(b, "type")?;
                require(matches!(kind, "text" | "reasoning"), Refusal::Unsafe)?;
                let active = self.block.take().ok_or(Refusal::Protocol)?;
                require(
                    active.0 == number(chunk, "index")? && active.1 == kind,
                    Refusal::Protocol,
                )?;
                self.next_block = self.next_block.checked_add(1).ok_or(Refusal::Limit)?;
                match kind {
                    "text" => self.stream_text.push_str(string(b, "text")?),
                    "reasoning" => (),
                    _ => return Err(Refusal::Unsafe),
                }
            }
            "usage"
                if self.stream_usage.is_none() && self.block.is_none() && self.next_block > 0 =>
            {
                self.stream_usage = Some(usage(field(chunk, "usage")?)?);
            }
            "finish" => {
                require(
                    self.block.is_none() && self.stream_usage.is_some(),
                    Refusal::Protocol,
                )?;
                require(
                    string(field(chunk, "reason")?, "kind")? == "stop",
                    Refusal::Incomplete,
                )?;
                self.stream_finished = true;
            }
            _ => return Err(Refusal::Protocol),
        }
        Ok(())
    }

    fn event(&mut self, event: &Value, s: Selection<'_>) -> Result<(), Refusal> {
        require(number(event, "seq")? == self.seq, Refusal::Protocol)?;
        self.seq = self.seq.checked_add(1).ok_or(Refusal::Limit)?;
        let typ = string(event, "type")?;
        if typ.starts_with("tool/") || typ.starts_with("approval/") || typ.starts_with("subagent/")
        {
            return Err(Refusal::Unsafe);
        }
        let d = field(event, "data")?;
        match typ {
            "agent/inbox/spliced" if self.phase <= 1 => {
                for m in field(d, "inserted")?.as_array().ok_or(Refusal::Protocol)? {
                    require(
                        string(m, "role")? == "user"
                            && string(field(m, "source")?, "kind")? == "user",
                        Refusal::Unsafe,
                    )?;
                    for b in field(m, "content")?.as_array().ok_or(Refusal::Protocol)? {
                        require(string(b, "type")? == "text", Refusal::Unsafe)?;
                    }
                }
            }
            "session/title" if self.phase == 2 => {
                require(
                    string(field(d, "source")?, "kind")? == "fallback",
                    Refusal::Unsafe,
                )?;
            }
            "turn/start" if self.running && self.phase == 0 => {
                require(number(d, "turn")? == 1, Refusal::Protocol)?;
                self.phase = 1;
            }
            "step/start" if self.phase == 1 => {
                require(
                    number(d, "turn")? == 1 && number(d, "step")? == 1,
                    Refusal::Protocol,
                )?;
                self.phase = 2;
            }
            "user/message" if self.phase == 2 && self.user.is_none() => {
                require(
                    string(d, "role")? == "user" && string(field(d, "source")?, "kind")? == "user",
                    Refusal::Unsafe,
                )?;
                for b in field(d, "content")?.as_array().ok_or(Refusal::Protocol)? {
                    require(string(b, "type")? == "text", Refusal::Unsafe)?;
                }
                self.user = Some(string(d, "id")?.to_owned());
            }
            "request/header" if self.phase == 2 && self.user.is_some() && !self.request => {
                let header = field(d, "header")?;
                route(field(header, "config")?, s)?;
                if let Some(tools) = header.get("tools") {
                    require(tools.as_array().is_some_and(Vec::is_empty), Refusal::Unsafe)?;
                }
                self.request = true;
            }
            "request/context" if self.request && !self.context => {
                route(d, s)?;
                self.context = true;
            }
            "assistant/chunk" => self.chunk(d)?,
            "assistant/message"
                if self.phase == 2 && self.stream_finished && self.message.is_none() =>
            {
                require(
                    number(d, "turn")? == 1 && number(d, "step")? == 1,
                    Refusal::Protocol,
                )?;
                let m = field(d, "message")?;
                let source = field(m, "source")?;
                require(
                    string(m, "role")? == "assistant" && string(source, "kind")? == "model",
                    Refusal::Protocol,
                )?;
                route(source, s)?;
                let mut text = String::new();
                for b in field(m, "content")?.as_array().ok_or(Refusal::Protocol)? {
                    match string(b, "type")? {
                        "text" => text.push_str(string(b, "text")?),
                        "reasoning" => (),
                        _ => return Err(Refusal::Unsafe),
                    }
                }
                require(
                    !text.is_empty() && text == self.stream_text,
                    Refusal::Protocol,
                )?;
                let reported = usage(field(d, "usage")?)?;
                require(self.stream_usage == Some(reported), Refusal::Usage)?;
                self.message = Some((text, reported));
            }
            "step/end" if self.phase == 2 && self.message.is_some() => {
                require(
                    number(d, "turn")? == 1 && number(d, "step")? == 1,
                    Refusal::Protocol,
                )?;
                self.phase = 3;
            }
            "turn/end" if self.phase == 3 => {
                require(
                    number(d, "turn")? == 1 && string(field(d, "reason")?, "kind")? == "completed",
                    Refusal::Incomplete,
                )?;
                self.phase = 4;
            }
            _ => return Err(Refusal::Protocol),
        }
        Ok(())
    }

    fn frame(&mut self, f: &Value, s: Selection<'_>) -> Result<(), Refusal> {
        require(
            string(f, "jsonrpc")? == "2.0" && !self.shutdown,
            Refusal::Protocol,
        )?;
        if let Some(method) = f.get("method") {
            require(self.initialized && !self.idle, Refusal::Protocol)?;
            require(f.get("id").is_none(), Refusal::Unsafe)?;
            let p = field(f, "params")?;
            require(string(p, "sessionId")? == s.session, Refusal::Route)?;
            match method.as_str() {
                Some("session.event") => self.event(field(p, "event")?, s),
                Some("session.status") => {
                    match string(p, "status")? {
                        "running" if !self.running && self.phase == 0 => self.running = true,
                        "idle" if self.phase == 4 && !self.idle => self.idle = true,
                        _ => return Err(Refusal::Protocol),
                    }
                    Ok(())
                }
                _ => Err(Refusal::Protocol),
            }
        } else {
            self.response(f)
        }
    }
}

/// Validate completed, captured output only. This never executes an SDK request.
pub fn decode_turn(transcript: &str, selection: Selection<'_>) -> Result<Observation, Refusal> {
    require(transcript.len() <= TOTAL_LIMIT, Refusal::Limit)?;
    require(
        !selection.session.is_empty()
            && !selection.provider.is_empty()
            && !selection.model.is_empty(),
        Refusal::Route,
    )?;
    let mut state = State::default();
    for line in transcript.lines() {
        let f = zodchi_json::parse(line, FRAME_LIMIT).map_err(|_| Refusal::Protocol)?;
        state.frame(&f, selection)?;
    }
    require(
        state.shutdown && state.receipt.is_some() && state.receipt == state.user,
        Refusal::Incomplete,
    )?;
    let (text, usage) = state.message.ok_or(Refusal::Incomplete)?;
    Ok(Observation {
        text,
        usage,
        selected_provider: selection.provider.to_owned(),
        selected_model: selection.model.to_owned(),
        served_model: None,
    })
}
