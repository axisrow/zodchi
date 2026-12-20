# GPT-6 Luna: Nokia 3310 workflow comparison

Same Russian task, base commit and isolated starting state for all 30 attempts. The workflows did **not** have identical full prompts: direct Codex has a harness preamble, while Zodchi has its own planning and edit context. Direct Codex ran before Zodchi. An HTML file delivered is not necessarily a usable implementation.

| Effort | Workflow | HTML delivered | Visual smoke passed | Cached input mean | Uncached input mean | Output mean | Total mean | 95% t interval for total mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| low | codex | 3/3 | 0 | 114,076 | 13,654 | 8,853 | 136,583 | 129,655 to 143,511 |
| low | zodchi | 3/3 | 2 | 0 | 5,056 | 1,955 | 7,011 | 4,093 to 9,930 |
| medium | codex | 3/3 | 1 | 107,992 | 10,747 | 6,534 | 125,272 | 45,475 to 205,070 |
| medium | zodchi | 2/3 | 2 | 1,536 | 3,531 | 1,306 | 6,374 | — |
| high | codex | 3/3 | 3 | 172,633 | 18,335 | 11,822 | 202,790 | 37,079 to 368,500 |
| high | zodchi | 3/3 | 1 | 3,072 | 1,988 | 4,307 | 9,367 | 6,264 to 12,471 |
| xhigh | codex | 3/3 | 2 | 487,850 | 38,434 | 30,439 | 556,724 | -105,070 to 1,218,517 |
| xhigh | zodchi | 3/3 | 3 | 1,685 | 11,770 | 14,760 | 28,215 | -21,137 to 77,567 |
| max | codex | 3/3 | 3 | 728,665 | 42,311 | 33,988 | 804,964 | 427,334 to 1,182,594 |
| max | zodchi | 2/3 | 2 | 2,528 | 17,264 | 25,226 | 45,017 | — |

Token statistics in the table are for delivered outputs, in tokens. `summary.json` also reports all metered attempts, including rejects. The intervals are exploratory; n below 3 is left blank and mathematical bounds are not truncated at zero. Cached input is a subset of input, not an extra charge on top. The shared weekly meter displayed 96% → 95% remaining for Codex and 95% → 95% across the Zodchi blocks. The display is rounded; it is not a per-run or exact cost estimate.

- Medium/03 was rejected for an empty edit to index.html; Max/01 for a proposal that was not strict JSON. Neither failure was rerun.
- A visual smoke pass means the page loaded without errors or external page requests and fit both desktop and mobile viewports. It does not certify the interactive Snake, SMS or ringtone features.
- Each delivered attempt includes the original HTML/CSS/JS, a standalone HTML when inlining succeeded, screenshots and browser checks. Public transcripts contain only the task and shareable response or artifact; private session logs and credentials are not included.
