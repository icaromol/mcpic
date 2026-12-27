import { tools as blur } from "@mcpic/blur/mcp";
import { tools as logokit } from "@mcpic/logokit/mcp";
import { tools as mask } from "@mcpic/mask/mcp";
import { tools as svgify } from "@mcpic/svgify/mcp";
import type { ToolDefinition } from "./tool.ts";

// The registration point: add the `tools` of each engine package.
export const tools: ToolDefinition[] = [
  ...svgify,
  ...blur,
  ...mask,
  ...logokit,
];
