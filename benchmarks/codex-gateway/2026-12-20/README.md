# Zodchi gateway smoke tests · 2026-12-20

These reports verify request delivery through Zodchi 1.0.14 and a separately built Codex CLI 0.179.0. They are not a quality benchmark. The synthetic prompt is the same in all six runs and the actual model was verified. One run per cell does not establish a confidence interval. Unchanged displayed quota is not zero charge.

| Model | Verified efforts | Reports |
| --- | --- | --- |
| GPT-6 Luna | low, medium, high, xhigh, max | [HTML index](gpt-6-luna/index.html) · [JSON matrix](gpt-6-luna/luna-matrix.json) |
| GPT-5.6 Luna | low | [HTML](gpt-5.6-luna/gpt-5.6-luna-low.html) · [JSON](gpt-5.6-luna/gpt-5.6-luna-low.json) · [transcript](gpt-5.6-luna/gpt-5.6-luna-low.jsonl) |

The planned matrix is 9 models × 5 reasoning levels, with 6 of 45 cells checked so far. The public transcripts include only the synthetic prompt, model response, and sanitized run data. No credentials, account identifiers, or local paths are included.

## Full HTML benchmark

- [GPT-6.3 Astra low](actual-html/gpt-6.3-astra/low/README.md): working Nokia 3310, browser checks, screenshots, source, transcript and measurements.
- [GPT-6.3 Astra medium](actual-html/gpt-6.3-astra/medium/README.md): working Nokia 3310, browser checks, screenshots, source, transcript and measurements.
- [GPT-6.3 Astra high](actual-html/gpt-6.3-astra/high/README.md): working Nokia 3310 with recorded narrow-viewport overflow; source, screenshots, transcript and measurements.
- [GPT-6.3 Astra xhigh](actual-html/gpt-6.3-astra/xhigh/README.md): working Nokia 3310 with recorded narrow-viewport overflow; source, screenshots, transcript and measurements.
- [GPT-6.3 Astra max](actual-html/gpt-6.3-astra/max/README.md): all exercised checks passed, including 390 px layout; original and standalone HTML, screenshots and measurements.
- [GPT-6.2 Astra low](actual-html/gpt-6.2-astra/low/README.md): working Nokia 3310 with no Snake pause; 390 px fits; original and standalone HTML, screenshots and measurements.
- [GPT-6.2 Astra medium](actual-html/gpt-6.2-astra/medium/README.md): all exercised app checks passed; generated patch recovered from the gateway because the wrapper receipt was missing.
- [GPT-6.2 Astra high](actual-html/gpt-6.2-astra/high/README.md): all exercised checks passed, including 390 px layout; original and standalone HTML, screenshots and measurements.
- [GPT-6.2 Astra xhigh](actual-html/gpt-6.2-astra/xhigh/README.md): all exercised checks passed, including 390 px layout and local SMS draft restoration after reloading.
- [GPT-6.2 Astra max](actual-html/gpt-6.2-astra/max/README.md): all exercised checks passed, including 390 px and local outgoing SMS restored after reload.
- [GPT-6.2 Sol low](actual-html/gpt-6.2-sol/low/README.md): all exercised checks passed, including 390 px and SMS draft restoration after reload.
- [GPT-6.2 Sol medium](actual-html/gpt-6.2-sol/medium/README.md): all exercised checks except Snake pause passed; 390 px fits, SMS draft survives reload.

## Paired Zodchi / Codex pilot
- [GPT-6.3 Astra medium / 01 / Codex](paired-html/gpt-6.3-astra/medium/01/codex/README.md): all exercised checks passed after an isolated tooling repair; mixed quota window, no limit attribution.
