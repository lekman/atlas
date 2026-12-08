import type { AtlasEvent } from "@atlas/core";
import { describe, expect, test } from "bun:test";

import { readDataset } from "./index";
import { applySession } from "./session-apply";
import { sessionRows } from "./session-state";
import {
  liveSession,
  seededDatabase,
  testContext,
} from "./tests/session-fixtures";

const at = new Date("2026-10-24T09:00:00Z");

function setup() {
  const database = seededDatabase();
  const recorded: AtlasEvent[] = [];
  const context = testContext(database, recorded);
  const agent = readDataset(database).agents.find(
    (each) => each.id === "schema",
  );
  if (!agent) throw new Error("the invented dataset has no schema agent");
  return { database, recorded, context, agent };
}

describe("applySession", () => {
  test("records a status change and stores the state when a session starts", () => {
    const { database, recorded, context, agent } = setup();
    const live = liveSession({ name: "Schema", status: "waiting" });
    applySession(context, agent, undefined, {
      state: "waiting",
      docked: false,
      sessionName: "schema",
      at,
      live,
    });
    expect(recorded).toEqual([
      {
        type: "status-change",
        agentId: "schema",
        to: "waiting",
        text: "Session waiting on you",
      },
    ]);
    expect(sessionRows(database).get("schema")).toMatchObject({
      lastState: "waiting",
      offlineSince: null,
    });
    expect(context.pending.get("schema")?.state).toBe("waiting");
  });

  test("records nothing when the state has not changed", () => {
    const { database, recorded, context, agent } = setup();
    const change = {
      state: "idle" as const,
      docked: false,
      sessionName: "schema",
      at,
    };
    applySession(context, agent, undefined, change);
    const count = recorded.length;
    applySession(context, agent, sessionRows(database).get("schema"), change);
    expect(recorded).toHaveLength(count);
  });

  test("keeps the time an agent first went offline", () => {
    const { database, context, agent } = setup();
    const change = {
      state: "offline" as const,
      docked: false,
      sessionName: "schema",
      at,
    };
    applySession(context, agent, undefined, change);
    const later = new Date("2026-10-24T10:00:00Z");
    applySession(context, agent, sessionRows(database).get("schema"), {
      ...change,
      at: later,
    });
    expect(sessionRows(database).get("schema")?.offlineSince).toBe(
      at.toISOString(),
    );
  });
});
