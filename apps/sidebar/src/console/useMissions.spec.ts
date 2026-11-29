import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { stubCommander } from "./tests/stubs";
import { useMissions } from "./useMissions";

describe("useMissions", () => {
  it("opens on today's list, unfiltered, with no task open", () => {
    const { runtime } = fakeRuntime();
    const items = [
      { ref: "db:1", title: "Move the depot alerts", customer: "kestrel" },
    ];
    const missions = probe(() => useMissions(runtime, items, stubCommander()));
    expect(missions.range).toBe("today");
    expect(missions.view).toBe("list");
    expect(missions.filter).toEqual({ done: false, waiting: false });
    expect(missions.query).toBe("");
    expect(missions.task).toBeNull();
    expect(missions.requestLine).toBeNull();
  });
});
