import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AtlasCurl } from "./atlas-curl";
import { AtlasHttp } from "./atlas-http";

const posted: { path: string; body: string }[] = [];
const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (request.method === "POST") {
      posted.push({ path, body: await request.text() });
      if (path.includes("taken"))
        return Response.json({ error: "already answered" }, { status: 409 });
      if (path.includes("bare")) return new Response("busy", { status: 500 });
      return Response.json({ ok: true });
    }
    if (path === "/api/dataset")
      return Response.json(
        { items: [] },
        { headers: { "X-Atlas-Sequence": "42" } },
      );
    if (path === "/api/empty") return new Response("");
    if (path === "/api/text") return new Response("not json");
    return new Response("gone", { status: 404, statusText: "Not Found" });
  },
});
const folder = mkdtempSync(join(tmpdir(), "atlas-http-"));
afterAll(() => {
  server.stop(true);
  rmSync(folder, { recursive: true, force: true });
});

/** The Atlas server at the test server, as the Python tests patched `_atlas_url`. */
class LocalAtlas extends AtlasHttp {
  override async url(): Promise<string> {
    return `http://127.0.0.1:${server.port}`;
  }
}
const atlas = new LocalAtlas(
  join(folder, "atlas.json"),
  new AtlasCurl("/usr/bin:/bin", {}),
);

describe("AtlasHttp", () => {
  test("reads JSON with the answer's headers in lower case, and an empty answer as {}", async () => {
    const headers: Record<string, string> = {};
    expect(await atlas.get("/api/dataset", headers)).toEqual({ items: [] });
    expect(headers["x-atlas-sequence"]).toBe("42");
    expect(await atlas.get("/api/empty")).toEqual({});
  });

  test("names each failure in its own words", async () => {
    await expect(atlas.get("/api/missing")).rejects.toThrow(
      "Atlas answered HTTP 404",
    );
    await expect(atlas.get("/api/text")).rejects.toThrow(
      "Atlas's answer wasn't JSON",
    );
    const gone = new (class extends AtlasHttp {
      override async url(): Promise<string> {
        return "http://127.0.0.1:9";
      }
    })("", new AtlasCurl("/usr/bin:/bin", {}));
    await expect(gone.get("/api/agents")).rejects.toThrow(
      "Atlas didn't answer; is the Mac mini awake and on the tailnet?",
    );
  });

  test("reads open questions with urllib's own error words", async () => {
    await expect(atlas.openQuestions()).rejects.toThrow(
      "HTTP Error 404: Not Found",
    );
  });

  test("posts an answer as json.dumps writes it, and passes Atlas's refusal on", async () => {
    await atlas.postAnswer("/api/questions/q-1/answer", { answer: "Örebro" });
    expect(posted.at(-1)).toEqual({
      path: "/api/questions/q-1/answer",
      body: '{"answer": "\\u00d6rebro"}',
    });
    await expect(
      atlas.postAnswer("/api/questions/taken/answer", {}),
    ).rejects.toThrow("Atlas refused the answer (409): already answered");
    await expect(
      atlas.postAnswer("/api/questions/bare/answer", {}),
    ).rejects.toThrow(/^Atlas refused the answer \(500\)$/);
  });
});

describe("atlas.json", () => {
  test("must be there, with an https url, and the network has its own words for it", async () => {
    const path = join(folder, "settings.json");
    const real = new AtlasHttp(path, new AtlasCurl("/usr/bin:/bin", {}));
    await expect(real.get("/api/agents")).rejects.toThrow(
      "atlas.json isn't in the configuration folder yet",
    );
    await expect(real.network()).rejects.toThrow(
      "atlas.json isn't in _Dashboard Sync yet",
    );
    writeFileSync(path, JSON.stringify({ url: "http://mini.example.test" }));
    await expect(real.get("/api/agents")).rejects.toThrow(
      "atlas.json needs an https url",
    );
    writeFileSync(path, JSON.stringify({ url: "https://mini.example.test/" }));
    expect(await real.url()).toBe("https://mini.example.test");
  });

  test("is not read when the environment names the server", async () => {
    const curl = new AtlasCurl("/usr/bin:/bin", {});
    const path = join(folder, "not-there.json");
    const named = new AtlasHttp(path, curl, "https://mini.example.test/x");
    expect(await named.url()).toBe("https://mini.example.test");
  });
});
