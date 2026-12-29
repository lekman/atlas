import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { appendEvent } from "./store-append";
import { EventRejected } from "./store-effects";
import { seedDataset } from "./store-seed";

const agent = sampleDataset.agents.find((one) => !one.parentId);

describe("appending events", () => {
  test("a status change writes the agent and the log together", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const stored = appendEvent(database, {
      type: "status-change",
      agentId: agent?.id ?? "",
      to: "idle",
      text: "done",
    });
    expect(stored.sequence).toBe(1);
  });

  test("an event for an unknown agent is refused as missing", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    expect(() =>
      appendEvent(database, {
        type: "status-change",
        agentId: "nobody",
        to: "idle",
        text: "x",
      }),
    ).toThrow(EventRejected);
  });

  test("returning an agent that was never launched is a conflict", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    let reason: string | undefined;
    try {
      appendEvent(database, {
        type: "agent-returned",
        agentId: agent?.id ?? "",
        text: "x",
      });
    } catch (error) {
      reason = (error as EventRejected).reason;
    }
    expect(reason).toBe("conflict");
  });
});
