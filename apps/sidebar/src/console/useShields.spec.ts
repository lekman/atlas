import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { stubWorklist } from "./tests/stubs";
import { useShields } from "./useShields";

describe("useShields", () => {
  it("lists every integration and no hosts before they report, with no row open", () => {
    const { runtime } = fakeRuntime();
    const now = new Date("2026-10-19T09:00:00Z");
    const shields = probe(() =>
      useShields(runtime, stubWorklist([]), { kind: "live" }, now),
    );
    expect(shields.integrations.map((i) => i.id)).toEqual([
      "tasks",
      "jira",
      "calendar",
      "hosts",
    ]);
    expect(shields.data).toMatchObject({
      hosts: null,
      hostsLive: false,
      hostsStoredAt: null,
      now,
    });
    expect(shields.selected).toBeNull();
  });
});
