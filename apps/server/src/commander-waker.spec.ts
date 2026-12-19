import { describe, expect, test } from "bun:test";

import {
  commanderRequest,
  commanderWaker,
  withoutTrailingSlashes,
} from "./commander-waker";
import type { WakeRequest } from "./dispatcher";

const token = async () => "test-token";
const now = () => new Date("2026-11-09T12:00:00.000Z");
const repository = "example-org/sample-app";

const request: WakeRequest = {
  requestId: "dash-atlas-0123456789abcdef",
  taskId: "task-1",
  clientName: "Ashgrove Consulting",
  title: "Fix it",
  url: `https://github.com/${repository}/pull/12`,
  key: `${repository}#12`,
  day: "2026-11-09",
};

describe("commanderWaker", () => {
  test("wakes an agent through Commander's request path", async () => {
    let sent:
      | { url: string; body: unknown; authorization: string | null }
      | undefined;
    const waker = commanderWaker({
      url: "http://commander.test/",
      token,
      now,
      fetch: async (url, init) => {
        sent = {
          url,
          body: JSON.parse(String(init.body)),
          authorization: new Headers(init.headers).get("authorization"),
        };
        return new Response(null, { status: 202 });
      },
    });
    await waker.wake(request);
    expect(sent).toEqual({
      url: "http://commander.test/requests",
      authorization: "Bearer test-token",
      body: commanderRequest(request, "2026-11-09T12:00:00Z"),
    });
  });

  test("names the status when Commander refuses", async () => {
    const waker = commanderWaker({
      url: "http://commander.test",
      token,
      fetch: async () => new Response("no", { status: 503 }),
    });
    await expect(waker.wake(request)).rejects.toThrow(
      "Commander answered HTTP 503",
    );
  });
});

describe("commanderRequest", () => {
  test("is the dashboard's execute request for the task", () => {
    expect(commanderRequest(request, "2026-11-09T12:00:00Z")).toEqual({
      id: "dash-atlas-0123456789abcdef",
      action: "execute",
      client: "Ashgrove Consulting",
      title: "Fix it",
      key: `${repository}#12`,
      link: request.url,
      band: "today",
      day: "2026-11-09",
      ref: "db:task-1",
      requestedAt: "2026-11-09T12:00:00Z",
    });
  });
});

describe("withoutTrailingSlashes", () => {
  test("trims the slashes an address ends with, and only those", () => {
    expect(withoutTrailingSlashes("http://commander.test///")).toBe(
      "http://commander.test",
    );
    expect(withoutTrailingSlashes("http://commander.test/a")).toBe(
      "http://commander.test/a",
    );
    expect(withoutTrailingSlashes("/".repeat(100_000))).toBe("");
  });
});
