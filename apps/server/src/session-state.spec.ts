import { describe, expect, test } from "bun:test";

import {
  agentSessionState,
  sessionRows,
  type SessionRow,
} from "./session-state";
import { seededDatabase, session } from "./tests/session-fixtures";
import * as schema from "./schema";

const at = new Date("2026-10-24T09:00:00Z");

function row(overrides: Partial<SessionRow> = {}): SessionRow {
  return {
    agentId: "schema",
    docked: false,
    sessionName: "schema",
    lastState: "idle",
    offlineSince: null,
    ...overrides,
  };
}

describe("agentSessionState", () => {
  test("takes Claude Code's change time and the session's activity", () => {
    const live = session({
      status: "busy",
      statusUpdatedAt: Date.parse("2026-10-24T08:50:00Z"),
      startedAt: Date.parse("2026-10-24T08:00:00Z"),
      toolCalls: 3,
    });
    expect(agentSessionState(undefined, undefined, "busy", at, live)).toEqual({
      state: "busy",
      since: "2026-10-24T08:50:00.000Z",
      activity: { startedAt: "2026-10-24T08:00:00.000Z", toolCalls: 3 },
    });
  });

  test("keeps the earlier since for the same state, else uses the poll", () => {
    const previous = {
      state: "limited" as const,
      since: "2026-10-24T08:00:00Z",
    };
    const live = session({ status: "idle" });
    expect(
      agentSessionState(previous, undefined, "limited", at, live).since,
    ).toBe("2026-10-24T08:00:00Z");
    expect(agentSessionState(previous, undefined, "idle", at, live).since).toBe(
      at.toISOString(),
    );
  });

  test("gives offline the time the session was first seen gone, and no activity", () => {
    const gone = row({
      lastState: "offline",
      offlineSince: "2026-10-24T07:00:00Z",
    });
    expect(agentSessionState(undefined, gone, "offline", at)).toEqual({
      state: "offline",
      since: "2026-10-24T07:00:00Z",
    });
    expect(agentSessionState(undefined, row(), "offline", at).since).toBe(
      at.toISOString(),
    );
  });
});

describe("sessionRows", () => {
  test("gives every stored row by agent id", () => {
    const database = seededDatabase();
    database.insert(schema.sessionAgents).values(row()).run();
    expect(sessionRows(database).get("schema")).toEqual(row());
  });
});
