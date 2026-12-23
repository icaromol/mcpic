import { McpServer } from "@modelcontextprotocol/server";
import manifest from "../package.json" with { type: "json" };
import { type RegisterTool, tools } from "./tools.ts";

export function createServer(registrations: RegisterTool[] = tools): McpServer {
  const server = new McpServer(
    { name: manifest.name, version: manifest.version },
    { capabilities: { tools: {} } },
  );
  for (const register of registrations) register(server);
  return server;
}
