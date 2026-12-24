import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../package.json" with { type: "json" };
import { createServer } from "../src/create-server.ts";
import type { ToolDefinition } from "../src/tool.ts";

const server = fileURLToPath(new URL("../src/server.ts", import.meta.url));
const guard = new URL("./no-network.mjs", import.meta.url).href;

const client = new Client({ name: "test", version: "0.0.0" });
afterEach(() => client.close());

// 64x64 white PNG with a black square in the middle.
function squarePng(): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const frame = Buffer.alloc(body.length + 8);
    frame.writeUInt32BE(data.length, 0);
    body.copy(frame, 4);
    frame.writeUInt32BE(crc32(body), body.length + 4);
    return frame;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(64, 0);
  header.writeUInt32BE(64, 4);
  header.set([8, 0], 8); // 8-bit grayscale
  const rows = Buffer.alloc(64 * 65, 255);
  for (let y = 0; y < 64; y++) {
    rows[y * 65] = 0; // filter: none
    if (y >= 16 && y < 48) rows.fill(0, y * 65 + 17, y * 65 + 49);
  }
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("stdio server", () => {
  it("traces a PNG, keeps existing files and never touches the network", async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--import", guard, server],
      stderr: "pipe",
    });
    let stderr = "";
    transport.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });

    await client.connect(transport);

    expect(client.getServerVersion()).toMatchObject({
      name: "mcpic",
      version: manifest.version,
    });
    expect((await client.listTools()).tools.map(({ name }) => name)).toEqual([
      "svgify_trace",
    ]);

    const folder = await mkdtemp(join(tmpdir(), "mcpic-"));
    try {
      const path = join(folder, "square.png");
      const output = join(folder, "square.svg");
      await writeFile(path, squarePng());
      const trace = (args: Record<string, unknown> = {}) =>
        client.callTool({
          name: "svgify_trace",
          arguments: { path, ...args },
        });

      expect((await trace()).isError).toBeUndefined();
      expect(await readFile(output, "utf8")).toContain("<svg");

      await writeFile(output, "mine");
      expect(await trace()).toMatchObject({ isError: true });
      expect(await readFile(output, "utf8")).toBe("mine");

      expect((await trace({ overwrite: true })).isError).toBeUndefined();
      expect(await readFile(output, "utf8")).toContain("<svg");
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
    expect(stderr).toBe("");
  });

  it("runs under a guard that does catch network use", () => {
    const attempt = spawnSync(
      process.execPath,
      ["--import", guard, "-e", "fetch('http://127.0.0.1:9')"],
      { encoding: "utf8" },
    );
    expect(attempt.status).not.toBe(0);
    expect(attempt.stderr).toContain("NETWORK ACCESS");
  });
});

describe("tool registration", () => {
  const probe: ToolDefinition = {
    name: "probe_echo",
    title: "Echo",
    description: "Test tool",
    inputSchema: {
      type: "object",
      properties: { text: { type: "string", description: "Text to echo." } },
      required: ["text"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
    run: async (args) => ({
      content: [{ type: "text", text: String(args.text) }],
    }),
  };

  it("maps a ToolDefinition to the SDK", async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createServer([probe]).connect(serverSide);
    await client.connect(clientSide);

    const { tools } = await client.listTools();
    const { run: _run, ...listed } = probe;

    expect(tools).toEqual([listed]);
    expect(
      await client.callTool({
        name: "probe_echo",
        arguments: { text: "hi" },
      }),
    ).toMatchObject({ content: [{ type: "text", text: "hi" }] });
    expect(
      await client.callTool({
        name: "probe_echo",
        arguments: { text: "hi", extra: 1 },
      }),
    ).toMatchObject({ isError: true });
  });
});
