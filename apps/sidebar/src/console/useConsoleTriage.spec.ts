import { describe, expect, it } from "bun:test";
import type { CommanderRequest, WorkItem } from "@atlas/ui/sidebar";

import { ConsoleStorage } from "./console-storage";
import { fakeRuntime, probe, settle, withStorage } from "./tests/probe";
import { stubCommander, stubWorklist } from "./tests/stubs";
import { useConsoleTriage } from "./useConsoleTriage";

const ungraded: WorkItem = {
  ref: "db:2",
  title: "Renew the yard lease",
  customer: "kestrel",
};
const done: CommanderRequest = {
  id: "triage-1",
  ref: "triage",
  action: "triage",
  state: "done",
  requestedAt: "2026-10-19T08:00:00Z",
  suggestions: [{ ref: "db:2", value: "medium", effort: "S" }],
};

describe("useConsoleTriage", () => {
  it("has Commander's suggestions ready, with the pane closed until they arrive on this page", () => {
    const { runtime } = fakeRuntime();
    const triage = probe(() =>
      useConsoleTriage(
        runtime,
        stubWorklist([ungraded]),
        stubCommander({ triage: done }),
      ),
    );
    expect(triage.state).toBe("ready");
    expect(triage.rows).toHaveLength(1);
    expect(triage.showing).toBe(false);
    expect(triage.press()).toBe(true);
  });

  it("asks Commander for suggestions when tasks wait for a grade", () => {
    const { runtime } = fakeRuntime();
    const commander = stubCommander();
    const triage = probe(() =>
      useConsoleTriage(runtime, stubWorklist([ungraded]), commander),
    );
    expect(triage.state).toBe("send");
    expect(triage.press()).toBe(false);
    expect(commander.sent).toEqual(["triage 1"]);
  });

  it("saves the grades, shows the fresh worklist, and keeps the request as saved", async () => {
    const fresh = { items: [{ ...ungraded, quadrant: "Q2-schedule" }] };
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/task_grade_many": () => ({
        structuredContent: { tasks: fresh },
      }),
    });
    const worklist = stubWorklist([ungraded]);
    const kept = await withStorage(async () => {
      const triage = probe(() =>
        useConsoleTriage(runtime, worklist, stubCommander({ triage: done })),
      );
      triage.save([{ ref: "db:2", value: "medium", effort: "S" }]);
      await settle();
    });
    expect(fake.calls[0]?.args).toEqual({
      grades: [{ ref: "db:2", value: "medium", effort: "S" }],
    });
    expect(worklist.applied).toEqual([fresh]);
    expect(kept.get(ConsoleStorage.TRIAGE_SAVED)).toBe("triage-1");
  });

  it("shows no suggestions for a request this device already saved", async () => {
    const { runtime } = fakeRuntime();
    await withStorage(
      () => {
        const triage = probe(() =>
          useConsoleTriage(
            runtime,
            stubWorklist([ungraded]),
            stubCommander({ triage: done }),
          ),
        );
        expect(triage.rows).toEqual([]);
        expect(triage.state).toBe("send");
      },
      { [ConsoleStorage.TRIAGE_SAVED]: "triage-1" },
    );
  });

  it("ends a request that gets no answer, with the reason", () => {
    const { runtime } = fakeRuntime();
    const silent: CommanderRequest = {
      ...done,
      id: "triage-2",
      state: "received",
      suggestions: [],
    };
    const late = new Date("2026-10-19T08:30:00Z");
    const first = probe(() =>
      useConsoleTriage(
        runtime,
        stubWorklist([ungraded]),
        stubCommander({ triage: silent }),
        late,
      ),
    );
    expect(first.state).toBe("failed");
    expect(first.error).toContain("did not answer");
  });

  it("shows no request the reader cancelled on this device", async () => {
    const { runtime } = fakeRuntime();
    const silent: CommanderRequest = {
      ...done,
      id: "triage-2",
      state: "received",
      suggestions: [],
    };
    await withStorage(
      () => {
        const triage = probe(() =>
          useConsoleTriage(
            runtime,
            stubWorklist([ungraded]),
            stubCommander({ triage: silent }),
            new Date("2026-10-19T08:30:00Z"),
          ),
        );
        expect(triage.state).toBe("send");
        expect(triage.error).toBeNull();
      },
      { [ConsoleStorage.TRIAGE_CANCELLED]: "triage-2" },
    );
  });
});
