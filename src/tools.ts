import type { McpServer } from "@modelcontextprotocol/server";

export type RegisterTool = (server: McpServer) => void;

// The registration point: add one entry per tool.
export const tools: RegisterTool[] = [];
