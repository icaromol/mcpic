<p align="center"><img src="https://raw.githubusercontent.com/icaromol/mcpic/main/brand/logo.png" alt="mcpic" width="360"></p>

# mcpic

Free, open source image editing MCP for AI agents.

One local MCP server for the mcpic tools. It runs on your machine over stdio and needs no API key.

| Tool | What it does |
| --- | --- |
| `svgify_trace` | Traces a local image into an editable SVG |
| `blur_apply` | Blurs or pixelates a region or the whole image. Not redaction: the content can sometimes be recovered |
| `mask_redact` | Reads a screenshot with OCR (English and Portuguese), covers passwords, API keys, tokens and personal data |

Input and output are absolute local paths. No file is overwritten unless the call asks for it. Detection can miss things: look at a redacted image before sharing it.

## Privacy

This statement covers the open source code: this server and the engine packages it installs (`@mcpic/svgify`, `@mcpic/blur`, `@mcpic/mask`).

- Free.
- No cookies.
- No analytics.
- No telemetry.
- Your image is processed on your machine. The server does not send it, or anything else, over the network. The OCR language data ships inside the package, so nothing is downloaded when a tool runs.

What it does not cover:

- **Your MCP host.** Whatever a tool returns goes to the host, which may send it to its model provider. `blur_apply` and `mask_redact` return paths, categories and numbers, never the image or the text they read. `svgify_trace` also returns the SVG itself when it is 20 KB or smaller; pass `include_svg: false` to keep it out of the reply.
- **Installing.** Your package manager downloads the code from GitHub and the npm registry.
- **The hosted website, mcpic.app.** It is a separate product with its own privacy policy.

How this was checked (2026-12-24): the MCP code of the three pinned engines only reads and writes local files. The tests and the evaluation run the server with [a guard](test/no-network.mjs) that fails on any socket, DNS lookup or `fetch` from JavaScript, the OCR worker included, and the evaluation also passes with the network switched off (`unshare -rn`). The guard does not see inside native or WebAssembly code. The MCP SDK depends on the OpenTelemetry API; mcpic installs no OpenTelemetry SDK or exporter, so nothing is recorded or sent.

## Glama

[![mcpic MCP server](https://glama.ai/mcp/servers/icaromol/mcpic/badges/score.svg)](https://glama.ai/mcp/servers/icaromol/mcpic)

The [Glama listing](https://glama.ai/mcp/servers/icaromol/mcpic) shows the tools and the quality score.

## Install

Needs Node 24 or later. No build and no API key.

```json
{
  "mcpServers": {
    "mcpic": { "command": "npx", "args": ["-y", "@mcpic/mcp"] }
  }
}
```

The install takes about 260 MB on disk, most of it the OCR models and runtime.

## Run from source

It needs Node 26 or later and pnpm.

```sh
pnpm install
pnpm build
```

Then point your MCP client at the built server:

```json
{
  "mcpServers": {
    "mcpic": {
      "command": "node",
      "args": ["/absolute/path/to/mcpic/dist/server.mjs"]
    }
  }
}
```

## Development

```sh
pnpm check   # lint and types
pnpm test    # protocol tests
pnpm eval    # quality evaluation, see docs/quality.md
```

## Docs

- [Spec](docs/spec.md)
- [Quality criterion and evaluation](docs/quality.md)
- [Discovery and MCP registries](docs/registries.md)

License: [AGPL-3.0-or-later](LICENSE).
