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
