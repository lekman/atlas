import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { fakeRuntime, probe, withStorage } from "./tests/probe";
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

  it("reopens the task this device kept, and keeps the one opened next", async () => {
    const { runtime } = fakeRuntime();
    const items = [
      { ref: "db:1", title: "Move the depot alerts", customer: "kestrel" },
      { ref: "db:2", title: "Draft the lab rota", customer: "halcyon" },
    ];
    const kept = await withStorage(
      () => {
        const missions = probe(() =>
          useMissions(runtime, items, stubCommander()),
        );
        expect(missions.task?.ref).toBe("db:2");
        missions.setSelected("db:1");
      },
      { [ConsoleStorage.TASK]: "db:2" },
    );
    expect(kept.get(ConsoleStorage.TASK)).toBe("db:1");
  });

  it("opens no task when the kept one is no longer on the board", async () => {
    const { runtime } = fakeRuntime();
    const items = [
      { ref: "db:1", title: "Move the depot alerts", customer: "kestrel" },
    ];
    await withStorage(
      () => {
        const missions = probe(() =>
          useMissions(runtime, items, stubCommander()),
        );
        expect(missions.task).toBeNull();
      },
      { [ConsoleStorage.TASK]: "db:404" },
    );
  });
});
