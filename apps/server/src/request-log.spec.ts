import { describe, expect, test } from "bun:test";

import { requestLine, SLOW_MILLISECONDS } from "./request-log";

const at = new Date("2026-03-04T09:15:30.250Z");
const after = (ms: number) => new Date(at.getTime() + ms);
const get = (path: string, userAgent?: string) =>
  new Request(`http://atlas.test${path}?token=hidden`, {
    headers: userAgent ? { "User-Agent": userAgent } : {},
  });

describe("requestLine", () => {
  test("starts with the ISO time and ends with the duration, without the query", () => {
    expect(requestLine(get("/api/dataset"), 200, at, after(12))).toBe(
      "2026-03-04T09:15:30.250Z GET /api/dataset 200 12ms",
    );
  });

  test("adds the User-Agent for /mcp only", () => {
    expect(
      requestLine(get("/mcp", "example-client/1.0"), 405, at, after(1)),
    ).toBe('2026-03-04T09:15:30.250Z GET /mcp 405 1ms "example-client/1.0"');
    expect(
      requestLine(get("/api/dataset", "example-client/1.0"), 200, at, at),
    ).toBe("2026-03-04T09:15:30.250Z GET /api/dataset 200 0ms");
  });

  test("cuts a long User-Agent", () => {
    const line = requestLine(get("/mcp", "x".repeat(500)), 405, at, at);
    expect(line?.endsWith(`"${"x".repeat(80)}"`)).toBe(true);
  });

  test("leaves out a quick, good health check", () => {
    expect(requestLine(get("/api/health"), 200, at, after(3))).toBeNull();
  });

  test("keeps a health check that was slow or failed", () => {
    expect(
      requestLine(get("/api/health"), 200, at, after(SLOW_MILLISECONDS)),
    ).toContain("/api/health 200");
    expect(requestLine(get("/api/health"), 503, at, at)).toContain(
      "/api/health 503",
    );
  });
});
