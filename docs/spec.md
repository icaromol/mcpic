# Spec

## What the server is

- One MCP server over stdio, published on npm as `@mcpic/mcp` and in the official MCP Registry. Run it with `npx -y @mcpic/mcp`.
- Built on the official TypeScript MCP SDK.
- Each tool comes from an engine package, installed as a separate dependency: `@mcpic/svgify`, `@mcpic/blur`, `@mcpic/mask`, `@mcpic/logokit`. This repository holds only the server.
- Input and output are absolute local paths. The server sends nothing over the network.
- No file is overwritten unless the caller asks for it.

## Current tools

| Tool | Engine | What it does |
| --- | --- | --- |
| `vectorize` | `@mcpic/svgify` | Traces a local image into an editable SVG |
| `blur` | `@mcpic/blur` | Blurs or pixelates a region or the whole image |
| `redact` | `@mcpic/mask` | Reads a screenshot with OCR and covers secrets and personal data |
| `logokit` | `@mcpic/logokit` | Builds a logo kit from an icon and a wordmark |

## Coming next

Not published yet.

New tools are planned:

- `fit`: crop and resize
- `convert`: PNG, JPEG, WebP, AVIF
- `compress`: to a target size or quality
- `upscale`: only if it passes testing on quality, size and model license

## Privacy

The file is processed locally. What the agent host sends to its model is outside this server's control.
