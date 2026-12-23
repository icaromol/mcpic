import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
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

describe("stdio server", () => {
  it("starts, lists its tools and never touches the network", async () => {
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
    expect((await client.listTools()).tools).toEqual([]);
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
