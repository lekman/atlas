import { afterAll, describe, expect, test } from "bun:test";
import { JsonRequests, NoAnswer } from "./json-requests";

const server = Bun.serve({
  port: 0,
  fetch: () =>
    new Response("{}", { status: 404, headers: { "X-Atlas-Sequence": "7" } }),
});
afterAll(() => server.stop(true));

describe("JsonRequests", () => {
  test("gives the status, the headers in lower case and the body", async () => {
    const reply = await JsonRequests.send(
      server.url.href,
      { method: "GET", headers: {} },
      5,
    );
    expect(reply.status).toBe(404);
    expect(reply.headers["x-atlas-sequence"]).toBe("7");
    expect(JsonRequests.refused(reply)).toBe(true);
    expect(JsonRequests.json(reply.body)).toEqual({});
  });

  test("rejects with NoAnswer when nothing answers", async () => {
    await expect(
      JsonRequests.send(
        "http://127.0.0.1:9/",
        { method: "GET", headers: {} },
        5,
      ),
    ).rejects.toBeInstanceOf(NoAnswer);
  });

  test("reads bodies as urllib and json.loads read them", () => {
    const bytes = (text: string) => new TextEncoder().encode(text);
    expect(JsonRequests.blank(bytes(" \r\n\t"))).toBe(true);
    expect(JsonRequests.blank(bytes("{}"))).toBe(false);
    expect(JsonRequests.jsonOr(new Uint8Array(), [])).toEqual([]);
    expect(JsonRequests.json(bytes('﻿{"a": 1}'))).toEqual({ a: 1 });
    expect(() => JsonRequests.json(new Uint8Array([0xff]))).toThrow();
  });
});
