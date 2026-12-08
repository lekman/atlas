import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { pollSafely, pollSessions, reportProblem } from "./session-poll";
import {
  seededDatabase,
  sessionFile,
  testContext,
} from "./tests/session-fixtures";

describe("reportProblem", () => {
  test("logs a problem once, until it changes or clears", () => {
    const logged: string[] = [];
    const context = testContext(seededDatabase(), [], logged);
    reportProblem(context, "one");
    reportProblem(context, "one");
    reportProblem(context, null);
    reportProblem(context, "one");
    reportProblem(context, "two");
    expect(logged).toEqual(["sessions: one", "sessions: one", "sessions: two"]);
  });
});

describe("pollSessions", () => {
  test("reports a folder it cannot read, once, and knows no agent session", () => {
    const logged: string[] = [];
    const context = testContext(seededDatabase(), [], logged, {
      directory: join(tmpdir(), "atlas-no-sessions"),
    });
    pollSessions(context);
    pollSessions(context);
    expect(context.health).toMatchObject({
      ok: false,
      error: "the sessions folder cannot be read",
    });
    expect(context.agentStates).toBeUndefined();
    expect(logged).toEqual(["sessions: the sessions folder cannot be read"]);
  });

  test("counts sessions but applies nothing until connected", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-sessions-"));
    writeFileSync(
      join(directory, "11.json"),
      sessionFile(11, "schema", "busy"),
    );
    const context = testContext(seededDatabase(), [], [], {
      directory,
      isAlive: () => true,
    });
    context.connection = undefined;
    pollSessions(context);
    expect(context.health).toMatchObject({
      ok: true,
      files: 1,
      live: 1,
      matched: 0,
    });
    expect(context.agentStates).toBeUndefined();
  });

  test("applies a read once connected", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-sessions-"));
    writeFileSync(
      join(directory, "11.json"),
      sessionFile(11, "schema", "busy"),
    );
    const context = testContext(seededDatabase(), [], [], {
      directory,
      isAlive: () => true,
    });
    pollSessions(context);
    expect(context.health).toMatchObject({ ok: true, live: 1, matched: 1 });
    expect(context.agentStates?.get("schema")?.state).toBe("busy");
  });
});

describe("pollSafely", () => {
  test("reports a poll that throws, and knows no agent session then", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-sessions-"));
    writeFileSync(
      join(directory, "11.json"),
      sessionFile(11, "schema", "busy"),
    );
    let broken = false;
    const logged: string[] = [];
    const context = testContext(seededDatabase(), [], logged, {
      directory,
      isAlive: () => true,
      now: () => {
        if (broken) throw new Error("the clock failed");
        return new Date("2026-10-24T09:00:00Z");
      },
    });
    pollSafely(context);
    expect(context.agentStates?.get("schema")?.state).toBe("busy");
    broken = true;
    expect(() => pollSafely(context)).not.toThrow();
    pollSafely(context);
    expect(context.health).toMatchObject({
      ok: false,
      error: "the sessions could not be read",
    });
    expect(context.agentStates).toBeUndefined();
    expect(logged).toEqual(["sessions: the sessions could not be read"]);
  });

  test("never throws, even when the log does", () => {
    const context = testContext(seededDatabase(), [], [], {
      now: () => {
        throw new Error("the clock failed");
      },
      log: () => {
        throw new Error("the log failed");
      },
    });
    expect(() => pollSafely(context)).not.toThrow();
    expect(context.health.ok).toBe(false);
  });
});
