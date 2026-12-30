import { describe, expect, it } from "vitest";
import released from "../.release-please-manifest.json" with { type: "json" };
import manifest from "../package.json" with { type: "json" };
import release from "../release-please-config.json" with { type: "json" };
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

describe("release automation", () => {
  it("moves the versions of server.json with the package", () => {
    expect(released["."]).toBe(manifest.version);
    expect(release.packages["."]["extra-files"]).toEqual(
      ["$.version", "$.packages[*].version"].map((jsonpath) => ({
        type: "json",
        path: "server.json",
        jsonpath,
      })),
    );
  });

  // npm provenance rejects a package whose repository is not the one that built it.
  it("points package.json at this repository", () => {
    expect(manifest.repository).toEqual({
      type: "git",
      url: "git+https://github.com/icaromol/mcpic.git",
    });
  });
});
