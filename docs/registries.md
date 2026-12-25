# Discovery: registries and how agents choose

Research for BMI-142 and SVG-66. Sources read on 2026-12-24. Directories change often, and the official registry is [still in preview](https://modelcontextprotocol.io/registry/about): check again before acting.

## Recommendation

1. Publish to the official MCP Registry. Others are built to read from it.
2. Then add the repository to Glama.
3. Then decide on the rest: a pull request to awesome-mcp-servers (needs the Glama listing), a GitHub MCP Registry request, and mcp.so (paid).

Nothing has been submitted anywhere. Each submission is the maintainer's decision.

## Before any listing

| Blocker | Today |
| --- | --- |
| The registry [does not take private servers](https://modelcontextprotocol.io/registry/about): the install method must be public | this repository and the engine repositories are private |
| The npm package must exist first, with `mcpName` in its `package.json` ([quickstart](https://modelcontextprotocol.io/registry/quickstart)) | `mcpic` is [not on npm](https://registry.npmjs.org/mcpic) (404); `package.json` has `"private": true` |
| `npx -y @mcpic/mcp` must install the engines | done in 0.1.0: every engine comes from the npm registry |

[`server.json`](../server.json) is ready for the npm package, with the name `io.github.icaromol/mcpic`. GitHub sign-in [only grants](https://modelcontextprotocol.io/registry/authentication) `io.github.<user>/`; a name under `app.mcpic/` would need DNS verification of mcpic.app. Its `version` must follow `package.json` (a test checks this).

## Where to list

| Place | How | Notes |
| --- | --- | --- |
| [Official MCP Registry](https://modelcontextprotocol.io/registry/quickstart) | `mcp-publisher login github`, then `publish` | Holds metadata only; description up to 100 characters. [Aggregators](https://modelcontextprotocol.io/registry/registry-aggregators) are expected to pull from its API |
| [Glama](https://glama.ai/mcp/faq) | "Add Server" with the GitHub repository | Runs license, security and health checks. [`glama.json`](https://glama.ai/blog/2025-07-08-what-is-glamajson) claims the listing |
| [awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers/blob/main/CONTRIBUTING.md) | pull request | Public repository; the pull request must include a backlink to the Glama listing |
| [GitHub MCP Registry](https://github.com/mcp) | unclear | The [launch post](https://github.blog/ai-and-ml/github-copilot/meet-the-github-mcp-registry-the-fastest-way-to-discover-mcp-servers/) says servers published to the official registry will appear automatically; a [third-party guide](https://lefthook.com/blog/where-to-list-your-mcp-server-2026) says to post an onboarding request in [a GitHub discussion](https://github.com/github/github-mcp-server/discussions/1257). Check after publishing |
| [mcp.so](https://mcp.so/submit) | form | The page offers $69 or $99 one-time; no free option was visible. Third-party guides still quote $39 |
| [PulseMCP](https://www.pulsemcp.com/submit) | nothing to do | The page refused our request (403). [Third parties report](https://agentmcpdirectory.com/guides/get-listed-in-registries) that submissions are paused and that it reads the official registry |
| [Smithery](https://smithery.ai/future) | no route confirmed | Its proxy and managed connections shut down on 2026-10-31; it says it stays as a directory of curated, verified servers |

## What is already there

Queries to `https://registry.modelcontextprotocol.io/v0.1/servers?search=<term>&limit=100`, counting distinct server names:

| Term | Names | Examples |
| --- | --- | --- |
| `mcpic` | 0 | |
| `blur` | 14 | `com.blurfaceinvideo/faceblur`, `com.dyndns-server.noon-ai/face-blur-redaction-mcp` |
| `redact` | 26 | `com.pdf-redaction/pdf-redaction-mcp`, `io.waafir/redact` |
| `svg` | 24 in the first page, more follow | `com.vecsnap/image-to-svg`, `com.pulsemcp/svg-tracer` |
| `image` | 58 in the first page, more follow | `ai.pictomancer/image-processing`, `co.byondr/image-tools` |

So "image editing MCP" alone does not set mcpic apart. The difference to state is concrete: local, no API key, hides secrets in screenshots before they reach a model. Whether people search for that is a hypothesis, not a measured demand. Nearby names that can be confused with ours: `mcpick` and the repository `JunyuZhan/mcpic`.

## How agents choose

- A client gets each tool's `name`, `title`, `description`, `inputSchema` and `annotations` ([MCP tools specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)). Annotations are untrusted unless the server is.
- [Anthropic's guide](https://www.anthropic.com/engineering/writing-tools-for-agents) advises describing a tool as to a new colleague, namespacing names (ours: `svgify_`, `blur_`, `mask_`) and measuring every description change with an evaluation. It reports that small refinements to descriptions can change results a lot.
- We found no source that says how any client or directory ranks servers against each other. Nothing here assumes it.

## Website (mcpic-web, not this repository)

- [`llms.txt`](https://llmstxt.org/) is a proposal for a Markdown file that helps agents use a website. Google says [its search ignores it](https://developers.google.com/search/docs/appearance/ai-features) and needs no special markup for its AI features.
- [Structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) helps Google understand a page and can produce rich results. We found no source that MCP clients or registries read it.

Neither replaces a registry listing: they concern the site's pages, not how a client finds or calls the server.
