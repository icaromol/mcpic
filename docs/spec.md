# Spec (draft)

- One server, stdio, published on npm as `mcpic`, run with `npx`.
- Built on the official TypeScript MCP SDK.
- Each tool comes from its engine package; this repository holds only the server.
- Input and output are absolute local paths. The server sends nothing over the network.
- Never overwrite a file unless the caller asks for it.

| Tool | Engine | State |
| --- | --- | --- |
| vectorize | svgify | prototype exists in the svgify repository |
| blur / pixelate | blur | needs an engine that runs in Node |
| mask | mask | OCR and rules exist; needs validation in Node |

Privacy note: the file is processed locally. What the agent host sends to its model is outside this server's control.

First release (0.1): vectorize only. Done when it installs with `npx` in an MCP client and writes an SVG.
