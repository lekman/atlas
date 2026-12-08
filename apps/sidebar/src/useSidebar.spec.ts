import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { defineSidebarConfig, fakeRuntime, probe } from "./console/tests/probe";
import type { SidebarConfig } from "./config";

defineSidebarConfig();
const { useSidebar } = await import("./useSidebar");

const config: SidebarConfig = {
  clients: [
    { key: "kestrel", name: "Kestrel Freight", slot: 1 },
    { key: "halcyon", name: "Halcyon Labs", slot: 2 },
  ],
  trackers: [],
};

const NOW = new Date(2026, 9, 19, 9, 30);

const ungraded: WorkItem[] = [
  { ref: "db:7", title: "Draft the lab rota", customer: "halcyon" },
  { ref: "db:8", title: "Renew the yard lease", customer: "kestrel" },
];

describe("useSidebar", () => {
  it("names a client the configuration knows, and any other as Other", () => {
    const { runtime } = fakeRuntime();
    const s = probe(() => useSidebar(runtime, config, NOW, null));
    expect(s.clientOf("halcyon")).toMatchObject({
      name: "Halcyon Labs",
      colour: "var(--client-2)",
    });
    expect(s.clientOf("meridian")).toEqual({
      name: "Other",
      colour: "var(--client-other)",
    });
    expect(s.clientKeys).toEqual(["kestrel", "halcyon"]);
  });

  it("shows every client, the worklist first, at the time it was given", () => {
    const { runtime } = fakeRuntime();
    const s = probe(() => useSidebar(runtime, config, NOW, null));
    expect(s.now).toBe(NOW);
    expect(s.tomorrow).toEqual(new Date(2026, 9, 20));
    expect(s.inFocus("kestrel")).toBe(true);
    expect(s.shown.selected).toBe("worklist");
    expect(s.shown.views.map((v) => v.id)).toEqual([
      "worklist",
      "agenda",
      "hosts",
    ]);
    expect(s.next).toBeNull();
  });

  it("offers Triage for ungraded tasks, to be graded by hand without suggestions", () => {
    const { runtime } = fakeRuntime();
    const s = probe(() => useSidebar(runtime, config, NOW, null));
    expect(s.triageFor(ungraded)).toMatchObject({
      label: "Triage 2",
      hint: "No suggestions yet; grade them by hand",
    });
  });
});
