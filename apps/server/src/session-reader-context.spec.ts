import { describe, expect, test } from "bun:test";

import { notReadYet } from "./session-health";
import { createReaderContext } from "./session-reader-context";
import { seededDatabase } from "./tests/session-fixtures";

describe("createReaderContext", () => {
  test("reads one folder from `directory`, with its sibling projects/", () => {
    const context = createReaderContext({
      database: seededDatabase(),
      directory: "/data/claude/sessions",
    });
    expect(context.folders).toEqual([
      {
        account: null,
        sessions: "/data/claude/sessions",
        projects: "/data/claude/projects",
      },
    ]);
    expect(context.forgetHours).toBe(24);
    expect(context.health).toBe(notReadYet);
    expect(context.agentStates).toBeUndefined();
    expect(context.connection).toBeUndefined();
  });

  test("prefers `folders`, and reads none without either", () => {
    const folders = [{ account: "a", sessions: "/s", projects: null }];
    const database = seededDatabase();
    expect(
      createReaderContext({ database, directory: "/x", folders }).folders,
    ).toBe(folders);
    expect(createReaderContext({ database }).folders).toEqual([]);
  });

  test("keeps the settings it is given", () => {
    const isAlive = () => false;
    const context = createReaderContext({
      database: seededDatabase(),
      forgetHours: 2,
      isAlive,
      host: "test-host",
      timeZone: "UTC",
    });
    expect(context).toMatchObject({
      forgetHours: 2,
      isAlive,
      host: "test-host",
      timeZone: "UTC",
    });
  });
});
