/** Invented agents and session files for the session reader's specs. */
import type { Agent, AtlasEvent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import type { AtlasDatabase } from "../database";
import { openDatabase, readDataset, seedDataset } from "../index";
import type { Session } from "../session-file";
import type { LiveSession } from "../session-live";
import {
  createReaderContext,
  type SessionConnection,
  type SessionReaderContext,
  type SessionReaderOptions,
} from "../session-reader-context";

/** An invented agent, for the cases the fixtures do not cover. */
export function agent(id: string, name: string): Agent {
  return {
    id,
    name,
    groupId: "upkeep",
    accountId: "claude-work",
    host: "mini",
    reach: "local",
    status: "idle",
    workingOn: [],
    note: "",
    classification: "internal",
    boundary: "home-server",
  };
}

/** A session with the fields every session has, and `overrides`. */
export function session(overrides: Partial<Session> = {}): Session {
  return { pid: 100, status: "idle", statusUpdatedAt: 0, ...overrides };
}

/** The shape Claude Code writes, with fields Atlas must never keep. */
export function sessionFile(
  pid: number,
  name: string,
  status: string,
  at = 1,
): string {
  return JSON.stringify({
    pid,
    sessionId: `0000000${pid}-aaaa-bbbb-cccc-000000000000`,
    cwd: "/Users/example/projects/sample-app",
    startedAt: 1,
    version: "9.9.9",
    kind: "interactive",
    entrypoint: "sdk-cli",
    name,
    nameSource: "user",
    nameSince: 1,
    status,
    statusUpdatedAt: at,
    updatedAt: at,
  });
}

/** A database seeded with the invented dataset. */
export function seededDatabase(): AtlasDatabase {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  return database;
}

/** A connection to `database` that keeps every recorded event in `recorded`. */
export function connectionTo(
  database: AtlasDatabase,
  recorded: AtlasEvent[],
): SessionConnection {
  return {
    dataset: () => readDataset(database),
    record: (event) => {
      recorded.push(event);
    },
  };
}

/** A reader context on `database` at a fixed time, connected, logging to `logged`. */
export function testContext(
  database: AtlasDatabase,
  recorded: AtlasEvent[] = [],
  logged: string[] = [],
  options: Partial<SessionReaderOptions> = {},
): SessionReaderContext {
  const context = createReaderContext({
    database,
    host: "test-host",
    now: () => new Date("2026-10-24T09:00:00Z"),
    log: (line) => logged.push(line),
    ...options,
  });
  context.connection = connectionTo(database, recorded);
  return context;
}

/** A live session on no account, with no usage limit. */
export function liveSession(overrides: Partial<LiveSession> = {}): LiveSession {
  return { ...session(), account: null, usageLimit: null, ...overrides };
}

/** The usage-limit line Claude Code writes at the end of a transcript. */
export function limitLine(at: string, resetsAt: string): string {
  const limits = {
    status: "rejected",
    resetsAt: Date.parse(resetsAt) / 1000,
    rateLimitType: "seven_day",
    overageStatus: "rejected",
  };
  return `${JSON.stringify({
    type: "assistant",
    timestamp: at,
    message: {
      model: "<synthetic>",
      content: [{ type: "text", text: "You've hit your weekly limit" }],
    },
    apiError: "usage_limit_reached",
    apiErrorParams: { rate_limit_info: limits },
    quotaLimits: limits,
    error: "rate_limit",
    isApiErrorMessage: true,
    apiErrorStatus: 429,
  })}\n`;
}
