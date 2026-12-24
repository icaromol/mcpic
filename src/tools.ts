import { tools as svgify } from "@mcpic/svgify/mcp";
import type { ToolDefinition } from "./tool.ts";

// The registration point: add the `tools` of each engine package.
export const tools: ToolDefinition[] = [...svgify];
