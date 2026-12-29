# Fork migration: Zodchi Community 2.0.1

This draft integrates upstream v2.0.1 (9f16f1081a86242d6b194582ab7e35455bb1e8b3) and retains fork main (c50c52d72ab74ebeb1954349fcaa8df051befb33) as a parent. Upstream 2.0.0 replaced the 1.x gateway, CLI and acceptance harness. The legacy implementations remain in Git history, not in the Community executable.

## Fork-specific changes

| Previous fork change | Community 2.0.1 disposition |
|---|---|
| #8 GLM model-name route | New parser accepts explicit model names for Claude/Codex. This does not establish Z.AI authorization; see #10. |
| #9 explicit DeepSeek route | Not present in the new provider architecture; keep open as a separate port, see #6. |
| #11 no hosted macOS test runners | Retained: fork checks run on Windows and Linux. |
| #12 strict JSON multi-file answers | Strict field, type and scope validation is retained, but retry semantics changed: malformed answers can be corrected within a bounded, reported attempt budget (`run.rs`; existing run scenario). The old one-call/no-retry guarantee is **not** equivalent. Treat this as a deliberate parity decision before merge, and count every attempt in the benchmark. |
| #13 explicit opt-in Z.AI Coding Plan route | Not present in Community; first-party Claude guard remains intact. Port separately through a supported explicit provider contract; #10 stays open until live model identity is verified. |
| #14 skip verified no-op edits | Add a regression to the new line-edit interface covering mixed, all-no-op and invalid answers. |
| #16 Windows test performance | Legacy test harness removed; no direct port. Measure the new standalone scenarios before introducing optimizations. |

## Acceptance and release restrictions

- New native Community tests, offline demo, fmt and clippy must pass. Independent acceptance is required before this draft is ready; hosted CI alone is not model acceptance.
- No credentials, account changes, provider fallback or live calls are part of this migration.
- Keep the 1.x fork available until required provider and workflow parity are accepted; do not merge this draft as a completed GLM migration. Local installed Zodchi is unchanged.
