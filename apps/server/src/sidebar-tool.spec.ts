import { describe, expect, test } from "bun:test";

import type { DashboardHost } from "./dashboard-host";
import { argumentLimit, callTool } from "./sidebar-tool";

const host = (calls: string[]): DashboardHost => ({
  async call(tool) {
    calls.push(tool);
    return { ok: true, result: { structuredContent: {} } };
  },
  close: async () => undefined,
});

const post = (body: string) =>
  new Request("http://atlas.test/api/host/dashboard/x", {
    method: "POST",
    body,
    headers: { "content-type": "application/json" },
  });

describe("the argument limits", () => {
  test("take 25 MB of files in base64 for herdr_upload, and 64 KB for any other tool", () => {
    expect(argumentLimit("herdr_upload")).toBeGreaterThan(
      Math.ceil((25 * 1024 * 1024) / 3) * 4,
    );
    expect(argumentLimit("herdr_upload")).toBe(36 * 1024 * 1024);
    expect(argumentLimit("herdr_send")).toBe(64 * 1024);
    expect(argumentLimit("worklist")).toBe(64 * 1024);
  });
});

describe("calling a tool", () => {
  test("forwards an allowed tool and refuses the rest", async () => {
    const calls: string[] = [];
    expect((await callTool(post("{}"), "worklist", host(calls))).status).toBe(
      200,
    );
    expect((await callTool(post("{}"), "sync_jira", host(calls))).status).toBe(
      404,
    );
    expect((await callTool(post("{}"), "worklist", undefined)).status).toBe(
      503,
    );
    expect((await callTool(post("[1]"), "worklist", host(calls))).status).toBe(
      400,
    );
    expect(calls).toEqual(["worklist"]);
  });

  test("holds a tool other than herdr_upload to 64 KB", async () => {
    const calls: string[] = [];
    const body = JSON.stringify({ text: "x".repeat(64 * 1024) });
    expect((await callTool(post(body), "herdr_send", host(calls))).status).toBe(
      413,
    );
    expect(
      (await callTool(post(body), "herdr_upload", host(calls))).status,
    ).toBe(200);
    expect(calls).toEqual(["herdr_upload"]);
  });
});
