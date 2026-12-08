import { afterAll, describe, expect, it } from "bun:test";

import { AtlasFailure, bearerToken, callTool, reasonOf } from "./atlas-call";

/** A local Atlas that answers each path with a fixed status and body. */
const replies: Record<string, { status: number; body: string }> = {
  "/json": {
    status: 200,
    body: JSON.stringify({
      result: { content: [{ text: JSON.stringify({ agents: [] }) }] },
    }),
  },
  "/stream": {
    status: 200,
    body: `event: message\ndata: ${JSON.stringify({ result: { content: [{ text: "plain words" }] } })}\n\n`,
  },
  "/down": { status: 503, body: "busy" },
  "/garbled": { status: 200, body: "not json at all" },
  "/error": { status: 200, body: JSON.stringify({ error: { code: -1 } }) },
  "/refused": {
    status: 200,
    body: JSON.stringify({ result: { isError: true, content: [] } }),
  },
};
const bearers: Array<string | null> = [];
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(request) {
    bearers.push(request.headers.get("authorization"));
    const reply = replies[new URL(request.url).pathname];
    return new Response(reply?.body ?? "", { status: reply?.status ?? 404 });
  },
});
const at = (path: string) => `http://127.0.0.1:${server.port}${path}`;
afterAll(() => server.stop(true));

const failure = async (promise: Promise<unknown>): Promise<AtlasFailure> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AtlasFailure) return error;
    throw error;
  }
  throw new Error("the call did not fail");
};

describe("callTool", () => {
  it("returns the reply parsed as JSON", async () => {
    expect(await callTool(at("/json"), "", "list_agents", {})).toEqual({
      agents: [],
    });
  });

  it("reads the last data line of an event stream, and keeps a reply that is not JSON as text", async () => {
    expect(await callTool(at("/stream"), "", "list_agents", {})).toBe(
      "plain words",
    );
  });

  it("sends the bearer token only when there is one", async () => {
    bearers.length = 0;
    await callTool(at("/json"), "secret", "list_agents", {});
    await callTool(at("/json"), "", "list_agents", {});
    expect(bearers).toEqual(["Bearer secret", null]);
  });

  it("fails with the status for an HTTP error", async () => {
    const error = await failure(callTool(at("/down"), "", "x", {}));
    expect([error.reason, error.status]).toEqual(["http", 503]);
  });

  it("fails as unreadable for a body that is not JSON", async () => {
    const error = await failure(callTool(at("/garbled"), "", "x", {}));
    expect(error.reason).toBe("unreadable");
    expect(error.cause).toBeInstanceOf(SyntaxError);
  });

  it("fails as refused for a JSON-RPC error or a tool error", async () => {
    expect((await failure(callTool(at("/error"), "", "x", {}))).reason).toBe(
      "refused",
    );
    expect((await failure(callTool(at("/refused"), "", "x", {}))).reason).toBe(
      "refused",
    );
  });

  it("fails as unreachable when nothing answers", async () => {
    const error = await failure(
      callTool("http://127.0.0.1:1/mcp", "", "x", {}),
    );
    expect(error.reason).toBe("unreachable");
    expect(error.cause).toBeInstanceOf(Error);
  });
});

describe("reasonOf", () => {
  it("gives the fixed reason, with the status for HTTP", () => {
    expect(reasonOf(new AtlasFailure("http", { status: 401 }))).toBe(
      "http 401",
    );
    expect(reasonOf(new AtlasFailure("refused"))).toBe("refused");
  });

  it("never gives an unknown error's own text", () => {
    expect(reasonOf(new Error("text a server wrote"))).toBe("unexpected");
  });

  it("never gives the text of a failure's cause", () => {
    const cause = new SyntaxError("text a server wrote");
    expect(reasonOf(new AtlasFailure("unreadable", { cause }))).toBe(
      "unreadable",
    );
  });
});

describe("bearerToken", () => {
  it("is empty for an Atlas on this machine", () => {
    expect(bearerToken("http://127.0.0.1:7400/mcp")).toBe("");
    expect(bearerToken("http://localhost/mcp")).toBe("");
  });
});
