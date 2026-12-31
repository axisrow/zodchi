# DSH protocol evidence (offline only)

This is a non-executing transcript validator, not a selectable production provider.
No changes to the first-party Claude/Codex clients or model routing are included.
No credentials, provider service, live model calls or shell/tool execution occur.

Evidence: installed DSH 0.1.1-rc.2, legacy SDK (server 0.0.1), local source commit
b150a551b8d465e31e418e1b2eaf5e79bbb7d28e. The captured positive and negative
fixtures in e2e-community/fixtures/dsh are actual SDK JSON-RPC output produced
by a synthetic llm-replay provider, not a live DeepSeek model. The registry was
empty: the synthetic tool call in the negative run returned UNKNOWN_TOOL and
still allowed the SDK turn to finish. Consequently this validator rejects tool
attempts as well as incomplete or ambiguous transcripts.

Usage is the SDK's reported usage: uncached input, output, cache reads and
cache writes when provided. An omitted counter stays unknown; it is not zero.
Selected provider/model are checked at the request and message boundaries,
but the independently served model is not exposed by the legacy SDK. It is
therefore always unknown. These observations must not be used to claim
verified live model identity or billing.

The current installed CLI has no sdk profile; modern upstream SDK protocol
is different and not covered by this legacy capture. In particular this
validator intentionally refuses unverified stream delta variants. Production
integration requires a documented supported runtime/profile, a constrained
no-tool configuration verified independently, an explicitly chosen official
DeepSeek account or billing route, secure process lifecycle and transport,
and live acceptance under separate authorization. Until then this component
is not registered in the production routing table.

Run acceptance with the repository's existing e2e-community binary and the
dsh- selector. The tests verify actual replay evidence plus rejection for
wrong routes, malformed/duplicate frames, missing terminal or usage and
tool attempts.
