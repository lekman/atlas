import { describe, expect, test } from "bun:test";

import { json, readJson, refusal } from "./sidebar-request";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://atlas.test/api/x", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  });

describe("reading a body", () => {
  test("parses JSON up to the limit", async () => {
    expect(await readJson(post('{"a":1}'), 7)).toEqual({ body: { a: 1 } });
  });

  test("refuses a body over the limit, counted in bytes", async () => {
    const read = await readJson(post('"åå"'), 5);
    expect("refused" in read && read.refused.status).toBe(413);
  });

  test("refuses a declared length over the limit before reading", async () => {
    const read = await readJson(post("{}", { "content-length": "100" }), 10);
    expect("refused" in read && read.refused.status).toBe(413);
  });

  test("stops reading a body sent without a length once it passes the limit", async () => {
    let pulled = 0;
    let cancelled = false;
    // An endless stream: a read that buffered it whole would never return.
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++;
        controller.enqueue(new Uint8Array(1024).fill(32));
      },
      cancel() {
        cancelled = true;
      },
    });
    const request = new Request("http://atlas.test/api/x", {
      method: "POST",
      body: endless,
      headers: { "content-type": "application/json" },
    });
    expect(request.headers.get("content-length")).toBeNull();
    const read = await readJson(request, 4096);
    expect("refused" in read && read.refused.status).toBe(413);
    expect(cancelled).toBe(true);
    expect(pulled).toBeLessThan(10);
  });

  test("reads a body sent in chunks, whole", async () => {
    const parts = ['{"text":', '"håll"', "}"];
    const chunked = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const part of parts)
          controller.enqueue(new TextEncoder().encode(part));
        controller.close();
      },
    });
    const request = new Request("http://atlas.test/api/x", {
      method: "POST",
      body: chunked,
      headers: { "content-type": "application/json" },
    });
    expect(await readJson(request, 100)).toEqual({ body: { text: "håll" } });
  });

  test("refuses another content type, and text that is not JSON", async () => {
    const form = await readJson(
      post("a=1", { "content-type": "application/x-www-form-urlencoded" }),
      100,
    );
    expect("refused" in form && form.refused.status).toBe(415);
    const broken = await readJson(post("{"), 100);
    expect("refused" in broken && broken.refused.status).toBe(400);
  });
});

describe("answers", () => {
  test("carry a code and a sentence, and are never cached", async () => {
    const answer = refusal(404, "not_in_manifest", "no such tool");
    expect(answer.status).toBe(404);
    expect(await answer.json()).toEqual({
      code: "not_in_manifest",
      error: "no such tool",
    });
    expect(json({ ok: true }).headers.get("cache-control")).toBe("no-store");
  });
});
