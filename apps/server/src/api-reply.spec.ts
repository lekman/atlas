import { describe, expect, test } from "bun:test";

import { json, jsonBody, maximumBodyBytes, problem } from "./api-reply";

const posted = (body: string, type = "application/json") =>
  new Request("http://atlas.test/api/questions/q-1/answer", {
    method: "POST",
    headers: { "content-type": type },
    body,
  });

describe("json and problem", () => {
  test("json is never cached or sniffed", async () => {
    const response = json({ ok: true }, 201);
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await response.json()).toEqual({ ok: true });
  });

  test("problem carries the message, and the details only when given", async () => {
    expect(await problem(404, "no route").json()).toEqual({
      error: "no route",
    });
    const detailed = problem(400, "does not match", [{ path: ["to"] }]);
    expect(detailed.status).toBe(400);
    expect(await detailed.json()).toEqual({
      error: "does not match",
      details: [{ path: ["to"] }],
    });
  });
});

describe("jsonBody", () => {
  test("reads a JSON body", async () => {
    expect(await jsonBody(posted('{"answer":"West"}'))).toEqual({
      body: { answer: "West" },
    });
  });

  test("refuses another content type with 415", async () => {
    const read = await jsonBody(posted("{}", "text/plain"));
    expect("problem" in read && read.problem.status).toBe(415);
  });

  test("refuses a body over the limit with 413", async () => {
    const read = await jsonBody(
      posted(JSON.stringify({ note: "x".repeat(maximumBodyBytes) })),
    );
    expect("problem" in read && read.problem.status).toBe(413);
  });

  test("refuses a body that is not JSON with 400", async () => {
    const read = await jsonBody(posted("{not json"));
    expect("problem" in read && read.problem.status).toBe(400);
  });
});
