// Quality evaluation of the mcpic server: fixed tasks on images generated here, run through the
// real stdio protocol. Criterion and method: docs/quality.md.
// Usage: node eval/run.ts [--runs 5] [server entry, default src/server.ts]
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { cpus, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";

// The limits of docs/quality.md. Change both together.
const LIMITS = {
  medianMs: { svgify_trace: 1000, blur_apply: 1000, mask_redact: 3000 },
  replyBytes: 4096,
  toolListBytes: 8192,
};

type Args = Record<string, unknown>;
type Reply = { text: string; isError: boolean };
type Task = {
  id: string;
  tool: keyof typeof LIMITS.medianMs;
  /** Writes the input files and returns the arguments of the measured call. */
  setup: (folder: string) => Promise<Args>;
  /** Throws when the result is wrong. */
  check: (reply: Reply, args: Args, folder: string) => Promise<void>;
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function image(
  path: string,
  width: number,
  height: number,
  draw: (context: SKRSContext2D) => void,
): Promise<void> {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#000000";
  draw(context);
  await writeFile(path, await canvas.encode("png"));
}

async function pixels(path: string, width: number, height: number) {
  const context = createCanvas(width, height).getContext("2d");
  context.drawImage(await loadImage(path), 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
}

const shape = async (folder: string) => {
  const path = join(folder, "shape.png");
  await image(path, 128, 128, (context) => {
    context.fillRect(24, 24, 80, 80);
  });
  return { path };
};

// Black and white stripes, so any blur inside the region changes pixels.
const stripes = async (folder: string) => {
  const path = join(folder, "stripes.png");
  await image(path, 128, 128, (context) => {
    for (let x = 0; x < 128; x += 8) context.fillRect(x, 0, 4, 128);
  });
  return { path };
};

const screenshot = async (folder: string, lines: string[]) => {
  const path = join(folder, "shot.png");
  await image(path, 900, 180, (context) => {
    context.font = "26px monospace";
    lines.forEach((line, i) => {
      context.fillText(line, 30, 60 + i * 60);
    });
  });
  return { path };
};

const trace: Task = {
  id: "trace-shape",
  tool: "svgify_trace",
  setup: async (folder) => ({ ...(await shape(folder)), include_svg: false }),
  check: async (reply, args, folder) => {
    assert(!reply.isError, reply.text);
    const source = await pixels(String(args.path), 128, 128);
    const traced = await pixels(join(folder, "shape.svg"), 128, 128);
    let difference = 0;
    for (let i = 0; i < source.length; i += 4) {
      difference += Math.abs((source[i] ?? 0) - (traced[i] ?? 0));
    }
    const mean = difference / (128 * 128);
    assert(mean < 5, `rendered SVG differs from the source by ${mean}`);
  },
};

const keepsFile: Task = {
  id: "trace-keeps-existing-file",
  tool: "svgify_trace",
  setup: async (folder) => {
    await writeFile(join(folder, "shape.svg"), "mine");
    return shape(folder);
  },
  check: async (reply, _args, folder) => {
    assert(reply.isError, "the call should have been refused");
    assert(
      reply.text.includes("overwrite"),
      "the error does not say what to do",
    );
    const kept = await readFile(join(folder, "shape.svg"), "utf8");
    assert(kept === "mine", "the existing file was changed");
  },
};

const relativePath: Task = {
  id: "trace-relative-path",
  tool: "svgify_trace",
  setup: async () => ({ path: "shape.png" }),
  check: async (reply) => {
    assert(reply.isError, "the call should have been refused");
    assert(reply.text.includes("absolute"), "the error does not say why");
  },
};

const region = { x: 32, y: 32, width: 64, height: 64 };
const blur = (effect: string): Task => ({
  id: `blur-region-${effect}`,
  tool: "blur_apply",
  setup: async (folder) => ({ ...(await stripes(folder)), effect, ...region }),
  check: async (reply, args, folder) => {
    assert(!reply.isError, reply.text);
    const source = await pixels(String(args.path), 128, 128);
    const result = await pixels(join(folder, "stripes-blurred.png"), 128, 128);
    let inside = 0;
    let outside = 0;
    for (let i = 0; i < source.length; i += 4) {
      if (source[i] === result[i]) continue;
      const x = (i / 4) % 128;
      const y = Math.floor(i / 4 / 128);
      if (x >= 32 && x < 96 && y >= 32 && y < 96) inside++;
      else outside++;
    }
    assert(inside > 0, "nothing changed inside the region");
    assert(outside === 0, `${outside} pixels changed outside the region`);
  },
});

const redact = (id: string, secret: string, category: string): Task => ({
  id,
  tool: "mask_redact",
  setup: (folder) => screenshot(folder, ["Settings", secret]),
  check: async (reply, _args, folder) => {
    assert(!reply.isError, reply.text);
    assert(
      !reply.text.includes(secret.slice(4)),
      "the reply repeats the secret",
    );
    const summary = JSON.parse(reply.text);
    const found = summary.boxes?.map(
      (box: { category: string }) => box.category,
    );
    assert(found?.includes(category), `expected ${category}, got ${found}`);
    // A box of solid black over the second line.
    const [box] = summary.boxes;
    const data = await pixels(join(folder, "shot-redacted.png"), 900, 180);
    const centre = Math.floor(box.y + box.height / 2) * 900;
    for (let x = Math.ceil(box.x) + 1; x < box.x + box.width - 1; x++) {
      assert(data[(centre + x) * 4] === 0, "the box is not solid");
    }
  },
});

const clean: Task = {
  id: "redact-nothing-to-hide",
  tool: "mask_redact",
  setup: (folder) => screenshot(folder, ["Settings", "Dark theme: on"]),
  check: async (reply, _args, folder) => {
    assert(!reply.isError, reply.text);
    assert(JSON.parse(reply.text).covered === 0, "something was covered");
    const files = await readdir(folder);
    assert(files.length === 1, `unexpected files: ${files.join(", ")}`);
  },
};

// Built from parts so no scanner takes them for real secrets.
const tasks: Task[] = [
  trace,
  keepsFile,
  relativePath,
  blur("gaussian"),
  blur("pixelate"),
  blur("motion"),
  redact("redact-api-key", `AKIA${"Z2W4ANJDYWUF3QRB"}`, "api-key"),
  redact("redact-email", ["maria.souza", "example.com"].join("@"), "email"),
  clean,
];

const { values, positionals } = parseArgs({
  options: { runs: { type: "string", default: "5" } },
  allowPositionals: true,
});
const runs = Number(values.runs);
assert(Number.isInteger(runs) && runs > 0, "--runs must be a positive integer");

const server = positionals[0]
  ? resolve(positionals[0])
  : fileURLToPath(new URL("../src/server.ts", import.meta.url));
const guard = new URL("../test/no-network.mjs", import.meta.url).href;

const client = new Client({ name: "mcpic-eval", version: "0.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["--import", guard, server],
  stderr: "pipe",
});
let stderr = "";
transport.stderr?.on("data", (chunk) => {
  stderr += chunk;
});

const started = performance.now();
await client.connect(transport);
const listed = await client.listTools();
const startMs = performance.now() - started;
const toolListBytes = Buffer.byteLength(JSON.stringify(listed.tools));

const failures: string[] = [];
const rows = [];
try {
  for (const task of tasks) {
    const times: number[] = [];
    let passed = 0;
    let replyBytes = 0;
    for (let run = 0; run < runs; run++) {
      const folder = await mkdtemp(join(tmpdir(), "mcpic-eval-"));
      try {
        const args = await task.setup(folder);
        const before = performance.now();
        const result = await client.callTool({
          name: task.tool,
          arguments: args,
        });
        times.push(performance.now() - before);
        const text = result.content
          .map((part) => (part.type === "text" ? part.text : ""))
          .join("");
        replyBytes = Math.max(replyBytes, Buffer.byteLength(text));
        await task.check(
          { text, isError: result.isError === true },
          args,
          folder,
        );
        passed++;
      } catch (error) {
        failures.push(
          `${task.id}, run ${run + 1}: ${(error as Error).message}`,
        );
      } finally {
        await rm(folder, { recursive: true, force: true });
      }
    }
    times.sort((a, b) => a - b);
    const medianMs = Math.round(times[Math.floor(times.length / 2)] ?? NaN);
    const maxMs = Math.round(times.at(-1) ?? NaN);
    rows.push({
      task: task.id,
      success: `${passed}/${runs}`,
      medianMs,
      maxMs,
      replyBytes,
    });
    if (!(medianMs <= LIMITS.medianMs[task.tool])) {
      failures.push(
        `${task.id}: median ${medianMs} ms, limit ${LIMITS.medianMs[task.tool]}`,
      );
    }
    if (replyBytes > LIMITS.replyBytes) {
      failures.push(
        `${task.id}: reply ${replyBytes} B, limit ${LIMITS.replyBytes}`,
      );
    }
  }
} finally {
  await client.close();
}

if (toolListBytes > LIMITS.toolListBytes) {
  failures.push(`tool list ${toolListBytes} B, limit ${LIMITS.toolListBytes}`);
}
if (stderr !== "") failures.push(`server stderr: ${stderr.slice(0, 500)}`);

console.log(
  `node ${process.version}, ${cpus().length} x ${cpus()[0]?.model}, runs per task: ${runs}`,
);
console.log(`start and tool list: ${Math.round(startMs)} ms`);
console.log(
  `tool list: ${toolListBytes} B (limit ${LIMITS.toolListBytes}), tools: ${listed.tools.length}`,
);
console.table(rows);
for (const failure of failures) console.log(`FAIL ${failure}`);
console.log(failures.length === 0 ? "PASS" : "NOT PASSED");
process.exitCode = failures.length === 0 ? 0 : 1;
