import { describe, expect, test } from "bun:test";

import type { DashboardHost } from "./dashboard-host";
import { openDatabase } from "./database";
import { createSidebarRoutes } from "./sidebar-routes";

const calls: string[] = [];
const dashboard: DashboardHost = {
  async call(tool) {
    calls.push(tool);
    return { ok: true, result: { structuredContent: {} } };
  },
  close: async () => undefined,
};

const routes = createSidebarRoutes({
  database: openDatabase(":memory:"),
  dashboard,
  page: () => "<html>sidebar</html>",
  broadcast: () => undefined,
});

const ask = (path: string, init: RequestInit = {}) => {
  const url = new URL(`http://atlas.test${path}`);
  return routes.handle(new Request(url, init), url);
};

describe("the sidebar routes", () => {
  test("send each path to its route", async () => {
    expect(await (await ask("/sidebar"))?.text()).toBe("<html>sidebar</html>");
    expect((await ask("/console"))?.status).toBe(404);
    expect((await ask("/api/sidebar/doc?path=board%2Fa"))?.status).toBe(200);
    const tool = await ask("/api/host/dashboard/worklist", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    });
    expect(tool?.status).toBe(200);
    expect(calls).toEqual(["worklist"]);
  });

  test("leave any other path to the rest of the API", async () => {
    expect(await ask("/api/health")).toBeUndefined();
    expect(await ask("/sidebar/extra")).toBeUndefined();
  });
});
