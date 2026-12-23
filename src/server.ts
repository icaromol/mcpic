#!/usr/bin/env node
// Speaks MCP over stdio: nothing but MCP messages may go to stdout.
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./create-server.ts";

serveStdio(() => createServer());
