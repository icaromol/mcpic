import { describe, expect, it } from "vitest";
import manifest from "../package.json" with { type: "json" };
import server from "../server.json" with { type: "json" };

// What the MCP Registry checks against the published npm package.
describe("server.json", () => {
  it("matches package.json", () => {
    expect(server.name).toBe(manifest.mcpName);
    expect(server.version).toBe(manifest.version);
    expect(server.packages).toMatchObject([
      { identifier: manifest.name, version: manifest.version },
    ]);
    expect(server.description.length).toBeLessThanOrEqual(100);
  });
});
