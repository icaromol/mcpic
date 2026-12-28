<p align="center"><img src="https://raw.githubusercontent.com/icaromol/mcpic/main/brand/logo.png" alt="mcpic" width="360"></p>

<h1 align="center">mcpic</h1>

<p align="center">Free, open source image editing MCP for AI agents.<br>Runs on your machine. No account, no API key.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@mcpic/mcp"><img src="https://img.shields.io/npm/v/%40mcpic%2Fmcp?color=0d62b8" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-0d62b8" alt="license AGPL-3.0"></a>
  <a href="#install"><img src="https://img.shields.io/badge/node-%E2%89%A524-0d62b8" alt="Node 24 or later"></a>
  <a href="https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.icaromol/mcpic"><img src="https://img.shields.io/badge/MCP_Registry-published-0d62b8" alt="Official MCP Registry"></a>
  <a href="https://mcpservers.org/servers/icaromol/mcpic"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org"></a>
</p>

<p align="center">
  <a href="https://glama.ai/mcp/servers/icaromol/mcpic"><img src="https://glama.ai/mcp/servers/icaromol/mcpic/badges/score.svg" alt="mcpic MCP server on Glama"></a>
</p>

<p align="center"><a href="https://mcpic.app">Website</a> · <a href="#install">Install</a> · <a href="#tools">Tools</a> · <a href="#coming-next">Coming next</a> · <a href="#privacy">Privacy</a> · <a href="#development">Development</a></p>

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

The [Glama listing](https://glama.ai/mcp/servers/icaromol/mcpic) shows the tools and the quality score.

## Tools

| Tool | What it does |
| --- | --- |
| `svgify_trace` | Traces a local image into an editable SVG |
| `blur_apply` | Blurs or pixelates a region or the whole image. Not redaction: the content can sometimes be recovered |
| `mask_redact` | Reads a screenshot with OCR (English and Portuguese), covers passwords, API keys, tokens and personal data |
| `logokit_export` | Builds a logo kit (SVG, PNG, WebP, PDF, favicon, app icons) from an icon and a wordmark. Labels get black and white versions with and without the label. PNG and JPEG input is experimental |

Input and output are absolute local paths. No file is overwritten unless the call asks for it. Detection can miss things: look at a redacted image before sharing it.


### Redact secrets in a screenshot

![A fake .env file before and after mask_redact](https://raw.githubusercontent.com/icaromol/mcpic/main/docs/images/mask.png)

### Trace an image to SVG

![A made-up logo as PNG and as SVG, zoomed](https://raw.githubusercontent.com/icaromol/mcpic/main/docs/images/svgify.png)

### Build a logo kit

![Kit of the mcpic logo: three layouts in five colour schemes](https://raw.githubusercontent.com/icaromol/mcpic-logokit/main/docs/images/kit.png)

### Blur or pixelate

![A made-up badge before and after blur_apply](https://raw.githubusercontent.com/icaromol/mcpic/main/docs/images/blur.png)

## Coming next

Not published yet. The tools above work today under the names in the table.

The next release renames the tools to one word each:

- `vectorize` (today `svgify_trace`)
- `blur` (today `blur_apply`)
- `redact` (today `mask_redact`)
- `logokit` (today `logokit_export`)

New tools are planned:

- `fit`: crop and resize
- `convert`: PNG, JPEG, WebP, AVIF
- `compress`: to a target size or quality
- `upscale`: only if it passes testing on quality, size and model license

## Privacy

This statement covers the open source code: this server and the engine packages it installs (`@mcpic/svgify`, `@mcpic/blur`, `@mcpic/mask`, `@mcpic/logokit`).

- Free.
- No cookies.
- No analytics.
- No telemetry.
- Your image is processed on your machine. The server does not send it, or anything else, over the network. The OCR language data ships inside the package, so nothing is downloaded when a tool runs.

What it does not cover:

- **Your MCP host.** Whatever a tool returns goes to the host, which may send it to its model provider. `blur_apply` and `mask_redact` return paths, categories and numbers, never the image or the text they read. `svgify_trace` also returns the SVG itself when it is 20 KB or smaller; pass `include_svg: false` to keep it out of the reply.
- **Installing.** Your package manager downloads the code from GitHub and the npm registry.
- **The hosted website, mcpic.app.** It is a separate product with its own privacy policy.

How this was checked (2026-12-27): the MCP code of the four pinned engines only reads and writes local files. The tests and the evaluation run the server with [a guard](test/no-network.mjs) that fails on any socket, DNS lookup or `fetch` from JavaScript, the OCR worker included, and the evaluation also passes with the network switched off (`unshare -rn`). The guard does not see inside native or WebAssembly code. The MCP SDK depends on the OpenTelemetry API; mcpic installs no OpenTelemetry SDK or exporter, so nothing is recorded or sent.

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
