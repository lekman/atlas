import { describe, expect, it } from "bun:test";

import {
  createServerRuntime,
  ServerRuntimes,
  type ServerStream,
  serverRuntimeFor,
} from "./server";

const page = (content: string | null) => ({
  document: {
    querySelector: () =>
      content === null
        ? null
        : {
            getAttribute: (name: string) =>
              name === "content" ? content : null,
          },
  },
  location: { origin: "https://atlas.example" },
  fetch: async () => Response.json({}),
});

describe("ServerRuntimes", () => {
  it("is what importers know as createServerRuntime and serverRuntimeFor", () => {
    expect(createServerRuntime).toBe(ServerRuntimes.create);
    expect(serverRuntimeFor).toBe(ServerRuntimes.forPage);
  });

  it("serves mcp and db, and refuses host with a plain not_granted", async () => {
    const runtime = ServerRuntimes.create({
      base: "https://atlas.example",
      fetch: (async () => Response.json({})) as unknown as typeof fetch,
      openStream: () => null,
    });
    expect(await runtime.use("mcp")).toHaveProperty("callTool");
    expect(await runtime.use("db")).toHaveProperty("doc");
    await expect(runtime.use("host")).rejects.toEqual({ code: "not_granted" });
  });

  it("finds the server runtime only on a page that carries the marker", () => {
    expect(ServerRuntimes.forPage(page("server"))).not.toBeNull();
    expect(ServerRuntimes.forPage(page("other"))).toBeNull();
    expect(ServerRuntimes.forPage(page(null))).toBeNull();
    expect(ServerRuntimes.forPage(null)).toBeNull();
    expect(ServerRuntimes.forPage({ ...page("server"), fetch: 1 })).toBeNull();
  });

  it("opens an EventSource when the page has one, and none otherwise", () => {
    const global = globalThis as { EventSource?: unknown };
    const before = global.EventSource;
    try {
      global.EventSource = undefined;
      expect(ServerRuntimes.defaultStream("https://a/s")).toBeNull();
      class Fake {
        constructor(readonly url: string) {}
      }
      global.EventSource = Fake;
      const stream = ServerRuntimes.defaultStream("https://a/s");
      expect((stream as ServerStream & { url: string }).url).toBe(
        "https://a/s",
      );
    } finally {
      global.EventSource = before;
    }
  });
});
