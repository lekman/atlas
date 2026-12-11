import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HttpTaskDatabase } from "./http-task-database";
import { Keychain } from "./keychain";

const root = mkdtempSync(join(tmpdir(), "task-database-"));
const seen: { authorization: string | null; body: unknown }[] = [];
let reply: () => Response = () =>
  Response.json({
    result: { content: [{ type: "text", text: '{"revision": 7}' }] },
  });
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: async (request) => {
    seen.push({
      authorization: request.headers.get("authorization"),
      body: await request.json(),
    });
    return reply();
  },
});
afterAll(() => {
  server.stop(true);
  rmSync(root, { recursive: true, force: true });
});

class StandInKeychain extends Keychain {
  override async token(service: string): Promise<string> {
    return `token-for-${service}`;
  }
}

const settings = {
  url: `http://127.0.0.1:${server.port}/mcp`,
  clients: { "meridian-bank": "meridian" },
};
const database = new HttpTaskDatabase(
  join(root, "tasks.json"),
  new StandInKeychain(),
);

describe("HttpTaskDatabase", () => {
  test("has no configuration without tasks.json, and checks the one it finds", async () => {
    expect(await database.configuration()).toBeNull();
    writeFileSync(
      join(root, "tasks.json"),
      JSON.stringify({ url: "ftp://x", clients: {} }),
    );
    await expect(database.configuration()).rejects.toThrow(
      "tasks.json needs a url and at least one client",
    );
    writeFileSync(join(root, "tasks.json"), JSON.stringify(settings));
    expect(await database.configuration()).toEqual(settings);
  });

  test("posts one tools/call with the Keychain token and reads the answer", async () => {
    expect(await database.call(settings, "task_get", { id: "m1" })).toEqual({
      revision: 7,
    });
    expect(seen.at(-1)).toEqual({
      authorization: "Bearer token-for-tasks-mcp-token",
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "task_get", arguments: { id: "m1" } },
      },
    });
  });

  test("names a refusal and a server that is not there", async () => {
    reply = () => new Response("no", { status: 401 });
    await expect(database.call(settings, "task_get", {})).rejects.toThrow(
      "the tasks server refused the token (401)",
    );
    reply = () => new Response("down", { status: 503 });
    await expect(database.call(settings, "task_get", {})).rejects.toThrow(
      "the tasks server answered HTTP 503",
    );
    const gone = { ...settings, url: "http://127.0.0.1:1/mcp" };
    await expect(database.call(gone, "task_get", {})).rejects.toThrow(
      "the tasks server didn't answer; is the Mac mini awake and on the tailnet?",
    );
  });
});
