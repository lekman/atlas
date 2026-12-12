import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CommanderHttp } from "./commander-http";

const TOKEN = "test-token-not-real";
let server: ReturnType<typeof Bun.serve>;
let folder = "";
const seen: {
  method: string;
  path: string;
  authorization: string | null;
  body: string;
}[] = [];

const settings = (contents: unknown) => {
  const path = join(folder, `commander-${seen.length}-${Math.random()}.json`);
  writeFileSync(
    path,
    typeof contents === "string" ? contents : JSON.stringify(contents),
  );
  return path;
};

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "commander-http-"));
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      seen.push({
        method: request.method,
        path: url.pathname + url.search,
        authorization: request.headers.get("authorization"),
        body: await request.text(),
      });
      if (url.pathname === "/requests")
        return Response.json([{ id: "dash-0123456789ab" }]);
      if (url.pathname === "/empty") return new Response(" \n");
      if (url.pathname === "/text") return new Response("not json");
      return new Response("no", { status: 503 });
    },
  });
});

afterAll(() => {
  server.stop(true);
  rmSync(folder, { recursive: true, force: true });
});

describe("CommanderHttp", () => {
  test("sends the token and the body as Python's json.dumps writes it, and reads the JSON answer", async () => {
    const commander = new CommanderHttp(
      settings({ url: `${server.url}`, token: TOKEN }),
    );
    const got = await commander.request("POST", "/requests", {
      title: "Depot Örebro",
    });
    expect(got).toEqual([{ id: "dash-0123456789ab" }]);
    const last = seen.at(-1);
    expect(last?.authorization).toBe(`Bearer ${TOKEN}`);
    expect(last?.body).toBe('{"title": "Depot \\u00d6rebro"}');
  });

  test("reads an empty answer as null", async () => {
    const commander = new CommanderHttp(
      settings({ url: server.url.href, token: TOKEN }),
    );
    expect(await commander.request("GET", "/empty")).toBeNull();
  });

  test("says what went wrong without the request or the token", async () => {
    const commander = new CommanderHttp(
      settings({ url: server.url.href, token: TOKEN }),
    );
    await expect(commander.request("GET", "/broken")).rejects.toThrow(
      "Commander answered HTTP 503",
    );
    await expect(commander.request("GET", "/text")).rejects.toThrow(
      "Commander's answer wasn't JSON",
    );
    const gone = new CommanderHttp(
      settings({ url: "http://127.0.0.1:9", token: TOKEN }),
    );
    await expect(gone.request("GET", "/requests")).rejects.toThrow(
      "Commander didn't answer; is the Mac mini awake and on the tailnet?",
    );
  });

  test("checks commander.json", async () => {
    await expect(
      new CommanderHttp(join(folder, "missing.json")).request("GET", "/"),
    ).rejects.toThrow("commander.json isn't in _Dashboard Sync yet");
    for (const contents of [
      { url: "ftp://x", token: TOKEN },
      { url: server.url.href },
    ])
      await expect(
        new CommanderHttp(settings(contents)).request("GET", "/"),
      ).rejects.toThrow("commander.json needs a url and a token");
  });
});
