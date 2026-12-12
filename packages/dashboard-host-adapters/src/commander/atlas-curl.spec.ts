import { afterAll, describe, expect, test } from "bun:test";
import { AtlasCurl } from "./atlas-curl";

/**
 * Answers with valid chunks of one byte every 20 ms, so no socket wait ever
 * times out and only the whole deadline can end the request.
 */
const server = Bun.serve({
  port: 0,
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/api/day")
      return Response.json({ day: { date: "2026-12-07" } });
    if (path === "/text") return new Response("not json");
    if (path === "/empty") return new Response("");
    if (path === "/refused") return new Response("no", { status: 503 });
    let sent = 0;
    const stream = new ReadableStream({
      async pull(controller) {
        await Bun.sleep(20);
        if (sent++ >= 400) controller.close();
        else controller.enqueue(new TextEncoder().encode(" "));
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/json" },
    });
  },
});
afterAll(() => server.stop(true));

const curl = new AtlasCurl("/usr/bin:/bin", { HOME: "/nowhere" });
const at = (path: string) => `http://127.0.0.1:${server.port}${path}`;

describe("WholeDeadlineTest", () => {
  test("cuts off an answer that keeps dribbling", async () => {
    const started = performance.now();
    await expect(curl.get(at("/dribble"), 0.5)).rejects.toThrow(
      /curl exit 28\)$/,
    );
    expect(performance.now() - started).toBeLessThan(1500);
  });
});

describe("AtlasCurl", () => {
  test("reads Atlas's JSON answer, and an empty one as {}", async () => {
    expect(await curl.get(at("/api/day"), 3)).toEqual({
      day: { date: "2026-12-07" },
    });
    expect(await curl.get(at("/empty"), 3)).toEqual({});
  });

  test("names a refusal by curl's exit, and an answer that is not JSON", async () => {
    await expect(curl.get(at("/refused"), 3)).rejects.toThrow(
      "Atlas didn't answer in time or refused (curl exit 22)",
    );
    await expect(curl.get(at("/text"), 3)).rejects.toThrow(
      "Atlas's answer wasn't JSON",
    );
  });

  test("says Atlas did not answer in time when curl is not there", async () => {
    await expect(
      new AtlasCurl("/nowhere", {}).get(at("/api/day"), 3),
    ).rejects.toThrow("Atlas didn't answer in time");
  });
});
