import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOOK = join(import.meta.dir, "hook.ts");
const SESSION = "9a2c3a17-1f1f-4e44-8281-947bc8d91990";

/** A local Atlas: `/mcp` answers every tool, `/down` fails every call. */
const calls: string[] = [];
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    if (new URL(request.url).pathname === "/down")
      return new Response("busy", { status: 500 });
    const tool = (await request.json()).params.name as string;
    calls.push(tool);
    const reply =
      tool === "list_agents"
        ? { agents: [{ id: "halcyon", name: "Halcyon", status: "running" }] }
        : { ok: true };
    return Response.json({
      result: { content: [{ text: JSON.stringify(reply) }] },
    });
  },
});
afterAll(() => server.stop(true));

let home: string;
beforeEach(() => {
  calls.length = 0;
  home = mkdtempSync(join(tmpdir(), "atlas-hook-"));
  const sessions = join(home, ".claude", "sessions");
  mkdirSync(sessions, { recursive: true });
  writeFileSync(
    join(sessions, "1.json"),
    JSON.stringify({ sessionId: SESSION, name: "halcyon-69" }),
  );
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

/** Runs the hook as Claude Code's detached copy runs it, with the input handed over. */
const runHanded = async (path: string, input: object) => {
  const child = Bun.spawn([process.execPath, HOOK], {
    env: {
      ...process.env,
      HOME: home,
      ATLAS_MCP_URL: `http://127.0.0.1:${server.port}${path}`,
      ATLAS_HOOK_INPUT: JSON.stringify(input),
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    code: await child.exited,
    output:
      (await new Response(child.stdout).text()) +
      (await new Response(child.stderr).text()),
  };
};

const start = {
  hook_event_name: "SubagentStart",
  session_id: SESSION,
  agent_id: "a1",
  agent_type: "Explore",
};

describe("the hook's detached copy", () => {
  it("launches a vessel for a subagent and tracks it", async () => {
    const { code, output } = await runHanded("/mcp", start);
    expect([code, output]).toEqual([0, ""]);
    expect(calls).toEqual(["list_agents", "launch_vessel"]);
    expect(
      existsSync(
        join(home, ".claude", "atlas", "vessels", SESSION, "subagent-a1"),
      ),
    ).toBe(true);
  });

  it("logs a fixed reason when Atlas fails, and exits quietly", async () => {
    const { code, output } = await runHanded("/down", start);
    expect([code, output]).toEqual([0, ""]);
    const log = readFileSync(
      join(home, ".claude", "atlas", "plugin.log"),
      "utf8",
    );
    expect(log).toMatch(/^\S+ SubagentStart list_agents http 500\n$/);
  });
});

describe("the hook as Claude Code runs it", () => {
  const runWith = async (stdin: string) => {
    const child = Bun.spawn([process.execPath, HOOK], {
      env: { ...process.env, HOME: home, ATLAS_HOOK_INPUT: "" },
      stdin: new TextEncoder().encode(stdin),
      stdout: "pipe",
      stderr: "pipe",
    });
    return [
      await child.exited,
      (await new Response(child.stdout).text()) +
        (await new Response(child.stderr).text()),
    ];
  };

  it("exits quietly on input that is not JSON", async () => {
    expect(await runWith("not json")).toEqual([0, ""]);
  });

  it("exits quietly on an event it ignores", async () => {
    expect(
      await runWith(
        JSON.stringify({ hook_event_name: "PreToolUse", session_id: SESSION }),
      ),
    ).toEqual([0, ""]);
  });
});
