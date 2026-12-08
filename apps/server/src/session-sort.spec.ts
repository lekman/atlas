import { describe, expect, test } from "bun:test";

import { sortSessions } from "./session-sort";
import { agent, liveSession } from "./tests/session-fixtures";

const roster = [
  agent("schema", "Schema"),
  agent("harbour", "Pier"),
  agent("harbour-two", "Harbour"),
];

describe("sortSessions", () => {
  test("keeps the most active session per agent and per unknown name", () => {
    const sorted = sortSessions(roster, [
      liveSession({ pid: 1, name: "schema-1", status: "idle" }),
      liveSession({ pid: 2, name: "schema-2", status: "busy" }),
      liveSession({ pid: 3, name: "Beacon", status: "idle" }),
      liveSession({ pid: 4, name: "beacon", status: "waiting" }),
      liveSession({ pid: 5, name: "harbour" }),
      liveSession({ pid: 6 }),
    ]);
    expect(sorted.byAgent.get("schema")?.pid).toBe(2);
    expect(sorted.unknown.get("beacon")).toMatchObject({
      name: "beacon",
      session: { pid: 4 },
    });
    expect(sorted.matched).toBe(2);
    expect(sorted.ambiguous).toBe(1);
    expect(sorted.unknown.size).toBe(1);
  });
});
