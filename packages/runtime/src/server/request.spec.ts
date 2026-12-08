import { describe, expect, it } from "bun:test";

import { ServerRequests } from "./request";

describe("ServerRequests.responseError", () => {
  it("takes a known code and the message from the body", async () => {
    const response = Response.json(
      { code: "tool_error", error: "broke" },
      { status: 500 },
    );
    expect(await ServerRequests.responseError(response)).toEqual({
      code: "tool_error",
      message: "broke",
    });
  });

  it("reads the status when the body has no known code", async () => {
    const status = async (n: number) =>
      (await ServerRequests.responseError(new Response("x", { status: n })))
        .code;
    expect(await status(401)).toBe("not_granted");
    expect(await status(403)).toBe("not_granted");
    expect(await status(404)).toBe("not_in_manifest");
    expect(await status(503)).toBe("server_unavailable");
    expect(await status(500)).toBe("upstream_error");
  });

  it("reads the status when the body is JSON null", async () => {
    const response = new Response("null", { status: 404 });
    expect(await ServerRequests.responseError(response)).toEqual({
      code: "not_in_manifest",
    });
  });
});

describe("ServerRequests.create", () => {
  it("sends JSON to the base and returns the answer", async () => {
    const sent: { url: string; init?: RequestInit }[] = [];
    const request = ServerRequests.create("https://a", (async (
      url: string,
      init?: RequestInit,
    ) => {
      sent.push({ url, init });
      return Response.json({ ok: 1 });
    }) as unknown as typeof fetch);
    expect(await request("PUT", "/x", { a: 1 })).toEqual({ ok: 1 });
    expect(sent[0]?.url).toBe("https://a/x");
    expect(sent[0]?.init?.body).toBe('{"a":1}');
    await request("GET", "/y");
    expect(sent[1]?.init?.headers).toEqual({});
    expect(sent[1]?.init).not.toHaveProperty("body");
  });

  it("rejects with a plain RuntimeError when the server fails or cannot be reached", async () => {
    const failing = ServerRequests.create(
      "https://a",
      (async () =>
        new Response("", { status: 404 })) as unknown as typeof fetch,
    );
    await expect(failing("GET", "/x")).rejects.toEqual({
      code: "not_in_manifest",
    });
    const offline = ServerRequests.create("https://a", (async () => {
      throw new TypeError("offline");
    }) as unknown as typeof fetch);
    await expect(offline("GET", "/x")).rejects.toEqual({
      code: "server_unavailable",
      message: "the Atlas server did not answer",
    });
  });
});
