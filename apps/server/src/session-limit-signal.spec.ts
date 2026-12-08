import type { UsageLimit } from "@atlas/collector";
import type { AtlasEvent } from "@atlas/core";
import { describe, expect, test } from "bun:test";

import { readDataset } from "./index";
import { reportLimit, type LimitedSession } from "./session-limit-signal";
import {
  liveSession,
  seededDatabase,
  testContext,
} from "./tests/session-fixtures";

const limit: UsageLimit = {
  kind: "weekly",
  at: "2026-10-24T08:55:00Z",
  resetsAt: "2026-10-25T18:00:00.000Z",
};

function schemaAgent(database: ReturnType<typeof seededDatabase>) {
  const found = readDataset(database).agents.find(
    (each) => each.id === "schema",
  );
  if (!found) throw new Error("the invented dataset has no schema agent");
  return found;
}

describe("reportLimit", () => {
  test("records one signal, then tells the listener", () => {
    const database = seededDatabase();
    const recorded: AtlasEvent[] = [];
    const told: LimitedSession[] = [];
    const context = testContext(database, recorded, [], {
      onUsageLimit: (session) => told.push(session),
    });
    const live = liveSession({ pid: 11, name: "Schema", sessionId: "s-1" });
    reportLimit(context, schemaAgent(database), live, limit, "Limit note");
    expect(recorded).toEqual([
      expect.objectContaining({
        type: "signal",
        key: "claude:usage-limit:s-1:2026-10-24T08:55:00Z",
        agentId: "schema",
        limitKind: "weekly",
        text: "Limit note",
      }),
    ]);
    expect(told).toEqual([
      {
        signalKey: "claude:usage-limit:s-1:2026-10-24T08:55:00Z",
        agentId: "schema",
        account: null,
        sessionName: "Schema",
        sessionId: "s-1",
        pid: 11,
        limit,
      },
    ]);
  });

  test("logs a listener that throws, and records nothing when not connected", () => {
    const database = seededDatabase();
    const recorded: AtlasEvent[] = [];
    const logged: string[] = [];
    const context = testContext(database, recorded, logged, {
      onUsageLimit: () => {
        throw new Error("the switch failed");
      },
    });
    reportLimit(context, schemaAgent(database), liveSession(), limit, "Note");
    expect(recorded).toHaveLength(1);
    expect(logged).toEqual(["sessions: the usage-limit listener failed"]);
    context.connection = undefined;
    reportLimit(context, schemaAgent(database), liveSession(), limit, "Note");
    expect(recorded).toHaveLength(1);
  });
});
