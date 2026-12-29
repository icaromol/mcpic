# Quality criterion

"The best image MCP for agents" is a goal, not a measurement (BMI-143, SVG-66). This is what gets measured. Run it with `pnpm eval`; it exits with an error when a limit is not met.

## Method

`eval/run.ts` starts the server, talks to it over stdio with the official MCP client, and runs each task 5 times (`--runs N` to change) on images it generates and deletes. No user image is read, nothing is recorded and nothing is sent. The server runs under the no-network guard. To evaluate the built server: `pnpm build && pnpm eval dist/server.mjs`. CI does that in `pnpm ci:extra`, so a limit that is not met blocks the release.

## Tasks

| Task | Passes when |
| --- | --- |
| `trace-shape` | the SVG, rendered, matches the source (mean grey difference under 5 of 255) |
| `trace-keeps-existing-file` | the call is refused, says `overwrite`, and the file is untouched |
| `trace-relative-path` | the call is refused and says the path must be absolute |
| `blur-region-gaussian`, `-pixelate`, `-motion` | pixels change inside the region and none outside it |
| `redact-api-key`, `redact-email` | the right category is found, the box is solid and the reply does not repeat the secret |
| `redact-nothing-to-hide` | nothing is covered and no file is written |

## Limits

| Measure | Limit | Measured on 2026-12-24 |
| --- | --- | --- |
| Task success | every run of every task | 45 of 45 |
| Network use and server errors on stderr | none | none |
| Median time of `vectorize` and `blur` | 1000 ms | slowest task: 52 to 75 ms across runs |
| Median time of `redact` | 3000 ms | slowest task: 243 to 322 ms across runs |
| Largest reply (cost per call: it goes into the model's context) | 4096 bytes | 340 bytes |
| Tool list (cost per session: names, descriptions, schemas) | 8192 bytes | 4764 bytes |

Measured with Node 26.15.1 on an i7-12700K, on 128×128 and 900×180 images. The time limits leave room for slower machines and say nothing about large photos. The server calls no paid service and needs no API key, so its own cost per call is zero; what the model charges depends on the host, and the two byte limits are what this server controls. `trace-shape` asks for `include_svg: false`, so the reply limit does not cover an inline SVG.

The limits are a first proposal. Changing one is the maintainer's decision, in this file and in `eval/run.ts` together.

## Not measured

- **Whether a model picks the right tool and fills its arguments** from a request in plain words. That needs a model, costs money per run and varies between runs; [Anthropic's guide](https://www.anthropic.com/engineering/writing-tools-for-agents) describes how to evaluate it (accuracy, runtime, tool calls, tokens, errors).
- **Comparison with other servers.** Passing these limits does not show that mcpic is better than another server.
- **OCR accuracy on real screenshots.** The two redaction tasks use clean, synthetic text. A pass is not proof that a screenshot is safe to share.

Until the first two are measured, do not claim "best" in public text.
