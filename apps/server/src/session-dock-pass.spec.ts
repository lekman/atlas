// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { readDataset } from "./index";
import * as schema from "./schema";
import { dockUnknown, forgetGone } from "./session-dock-pass";
import { dockSession } from "./session-docked";
import { sessionRows } from "./session-state";
import {
  agent,
  liveSession,
  seededDatabase,
  testContext,
} from "./tests/session-fixtures";

const at = new Date("2026-10-24T09:00:00Z");

function docked() {
  const database = seededDatabase();
  const context = testContext(database);
  dockSession(
    database,
    "test-host",
    readDataset(database),
    liveSession(),
    "Beacon",
  );
  return { database, context };
}

describe("forgetGone", () => {
  test("forgets a docked agent once its name is on the roster", () => {
    const { database, context } = docked();
    const roster = [agent("beacon", "Beacon")];
    expect(
      forgetGone(context, roster, sessionRows(database), new Map(), at),
    ).toBe(true);
    expect(sessionRows(database).size).toBe(0);
  });

  test("forgets one offline for the whole window, and keeps a live one", () => {
    const { database, context } = docked();
    database
      .update(schema.sessionAgents)
      .set({ offlineSince: "2026-10-23T08:00:00Z" })
      .run();
    const live = new Map([
      ["beacon", { session: liveSession({ name: "Beacon" }), name: "Beacon" }],
    ]);
    expect(forgetGone(context, [], sessionRows(database), live, at)).toBe(
      false,
    );
    expect(forgetGone(context, [], sessionRows(database), new Map(), at)).toBe(
      true,
    );
  });
});

describe("dockUnknown", () => {
  test("docks each unknown name once", () => {
    const { database, context } = docked();
    const unknown = new Map([
      ["beacon", { session: liveSession({ name: "Beacon" }), name: "Beacon" }],
      [
        "lantern",
        { session: liveSession({ name: "Lantern" }), name: "Lantern" },
      ],
    ]);
    const connection = context.connection!;
    expect(
      dockUnknown(context, connection, connection.dataset(), unknown),
    ).toEqual({ changed: true, error: null });
    expect(
      [...sessionRows(database).values()].map((row) => row.sessionName),
    ).toEqual(["beacon", "lantern"]);
  });

  test("reports a dataset with no home group to dock in", () => {
    const { context } = docked();
    const connection = context.connection!;
    const homeless = { ...connection.dataset(), accounts: [] };
    const unknown = new Map([
      [
        "lantern",
        { session: liveSession({ name: "Lantern" }), name: "Lantern" },
      ],
    ]);
    expect(dockUnknown(context, connection, homeless, unknown)).toEqual({
      changed: false,
      error: "no home group or account to dock unknown sessions in",
    });
  });
});
