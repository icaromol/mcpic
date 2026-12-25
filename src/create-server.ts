import { fromJsonSchema, McpServer } from "@modelcontextprotocol/server";
import manifest from "../package.json" with { type: "json" };
import type { ToolDefinition } from "./tool.ts";
import { tools } from "./tools.ts";

export function createServer(definitions: ToolDefinition[] = tools): McpServer {
  const server = new McpServer(
    { name: "mcpic", version: manifest.version },
    { capabilities: { tools: {} } },
  );
  for (const { name, inputSchema, run, ...config } of definitions) {
    server.registerTool(
      name,
      {
        ...config,
        inputSchema: fromJsonSchema<Record<string, unknown>>(inputSchema),
      },
      (args) => run(args),
    );
  }
  return server;
}
