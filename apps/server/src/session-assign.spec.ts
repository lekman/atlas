import type { AtlasEvent } from "@atlas/core";
import { describe, expect, test } from "bun:test";

import { readDataset } from "./index";
import { applyRead } from "./session-assign";
import {
  liveSession,
  seededDatabase,
  testContext,
} from "./tests/session-fixtures";

const at = new Date("2026-10-24T09:00:00Z");

describe("applyRead", () => {
  test("throws when the reader is not connected", () => {
    const context = testContext(seededDatabase());
    context.connection = undefined;
    expect(() => applyRead(context, [], at)).toThrow("not connected");
  });

  test("moves roster agents, docks unknown sessions, and tells listeners", () => {
    const database = seededDatabase();
    const recorded: AtlasEvent[] = [];
    const context = testContext(database, recorded);
    let told = 0;
    context.listeners.add(() => told++);
    const counts = applyRead(
      context,
      [
        liveSession({ pid: 1, name: "test-runner-1", status: "busy" }),
        liveSession({ pid: 2, name: "Beacon", status: "waiting" }),
      ],
      at,
    );
    expect(counts).toEqual({
      matched: 1,
      unknownDocked: 1,
      ambiguous: 0,
      error: null,
    });
    expect(told).toBe(1);
    expect(
      readDataset(database).agents.find((each) => each.id === "test-runner")
        ?.status,
    ).toBe("idle");
    expect(recorded).toContainEqual(
      expect.objectContaining({ agentId: "test-runner", to: "running" }),
    );
    expect(context.agentStates?.get("test-runner")?.state).toBe("busy");
    expect(context.agentStates?.get("session-beacon")?.state).toBe("waiting");
  });

  test("reports the usage limit of a session docked while limited", () => {
    const database = seededDatabase();
    const recorded: AtlasEvent[] = [];
    const told: string[] = [];
    const context = testContext(database, recorded, [], {
      onUsageLimit: (session) => told.push(session.agentId),
    });
    const usageLimit = {
      kind: "weekly" as const,
      at: "2026-10-24T08:55:00Z",
      resetsAt: "2026-10-25T18:00:00.000Z",
    };
    applyRead(context, [liveSession({ name: "Beacon", usageLimit })], at);
    expect(recorded).toContainEqual(
      expect.objectContaining({ type: "signal", agentId: "session-beacon" }),
    );
    expect(told).toEqual(["session-beacon"]);
    expect(
      readDataset(database).agents.find((each) => each.id === "session-beacon"),
    ).toMatchObject({ status: "blocked" });
  });
});
