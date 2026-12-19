// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { readDataset } from "./index";
import * as schema from "./schema";
import {
  dockedAgentId,
  dockedNote,
  dockSession,
  forgetDocked,
  sessionSlug,
} from "./session-docked";
import { sessionRows } from "./session-state";
import { agent, seededDatabase, session } from "./tests/session-fixtures";

describe("docked agents", () => {
  test("a docked agent's id never collides", () => {
    expect(dockedAgentId("Lighthouse Keeper!", new Set())).toBe(
      "session-lighthouse-keeper",
    );
    expect(
      dockedAgentId(
        "lighthouse",
        new Set(["session-lighthouse", "session-lighthouse-2"]),
      ),
    ).toBe("session-lighthouse-3");
    expect(dockedAgentId("***", new Set())).toBe("session");
  });

  test("a session name becomes a lower-case slug", () => {
    expect(sessionSlug("  Café Night-Shift ")).toBe("cafe-night-shift");
    expect(sessionSlug("--a--b--")).toBe("a-b");
    expect(sessionSlug("-".repeat(50_000))).toBe("");
  });

  test("docks a session at home, then forgets it and its vessels", () => {
    const database = seededDatabase();
    const docked = dockSession(
      database,
      "test-host",
      readDataset(database),
      session({ status: "busy" }),
      "Beacon",
    );
    expect(docked).toBe(true);
    const added = readDataset(database).agents.find(
      (each) => each.id === "session-beacon",
    );
    expect(added).toMatchObject({
      name: "Beacon",
      host: "test-host",
      status: "running",
      note: dockedNote,
    });
    expect(sessionRows(database).get("session-beacon")).toMatchObject({
      docked: true,
      sessionName: "beacon",
      lastState: "busy",
    });
    database
      .insert(schema.agents)
      .values({
        ...agent("beacon-vessel", "Beacon vessel"),
        groupId: added!.groupId,
        parentId: "session-beacon",
      })
      .run();
    forgetDocked(database, "session-beacon");
    const ids = readDataset(database).agents.map((each) => each.id);
    expect(ids).not.toContain("session-beacon");
    expect(ids).not.toContain("beacon-vessel");
  });

  test("docks nothing without a home group and an account", () => {
    const database = seededDatabase();
    const dataset = { ...readDataset(database), accounts: [] };
    expect(dockSession(database, "h", dataset, session(), "Beacon")).toBe(
      false,
    );
  });
});
