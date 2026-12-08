import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, fakeRuntime, probe } from "./console/tests/probe";
import type { SidebarConfig } from "./config";

defineSidebarConfig();
const { useSidebarData } = await import("./useSidebarData");

const config: SidebarConfig = {
  clients: [
    { key: "kestrel", name: "Kestrel Freight", slot: 1 },
    { key: "halcyon", name: "Halcyon Labs", slot: 2 },
  ],
  trackers: [
    { client: "kestrel", source: "Jira", logo: "jira", release: true },
    {
      client: "halcyon",
      source: "GitHub",
      logo: "github",
      github: { owner: "halcyon-labs", name: "rota" },
    },
  ],
};

describe("useSidebarData", () => {
  it("finds each tracker and the client with release status", () => {
    const { runtime } = fakeRuntime();
    const data = probe(() =>
      useSidebarData(runtime, config, new Date(2026, 9, 19, 9, 30)),
    );
    expect(data.jiraTracker?.client).toBe("kestrel");
    expect(data.githubTracker?.client).toBe("halcyon");
    expect(data.mondayTracker).toBeUndefined();
    expect(data.releaseClient).toBe("kestrel");
  });

  it("has no worklist before the first read", () => {
    const { runtime } = fakeRuntime();
    const data = probe(() =>
      useSidebarData(runtime, config, new Date(2026, 9, 19, 9, 30)),
    );
    expect(data.workItems).toBeNull();
    expect(data.commander.error).toBeNull();
    expect(data.planning.busy).toBe(false);
  });
});
