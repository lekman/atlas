import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import * as schema from "./schema";
import { applyEffect, EventRejected } from "./store-effects";
import { seedDataset } from "./store-seed";

const agent = sampleDataset.agents[0];

describe("event effects", () => {
  test("a status change writes the agent's status and note", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    database.transaction((transaction) =>
      applyEffect(
        transaction,
        {
          type: "status-change",
          agentId: agent?.id ?? "",
          to: "idle",
          text: "done",
        },
        undefined,
      ),
    );
    const row = database.select().from(schema.agents).all()[0];
    expect(row).toMatchObject({ status: "idle", note: "done" });
  });

  test("an event that changes nothing stored is accepted", () => {
    const database = openDatabase(":memory:");
    expect(() =>
      database.transaction((transaction) =>
        applyEffect(
          transaction,
          { type: "agent-message", from: "a", to: "b", text: "hi" },
          undefined,
        ),
      ),
    ).not.toThrow();
  });

  test("an answer to an unknown question is refused as missing", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    expect(() =>
      database.transaction((transaction) =>
        applyEffect(
          transaction,
          {
            type: "question-answered",
            questionId: "nope",
            answer: "x",
            decision: { id: "d", title: "t", at: "2026-03-12T09:00:00.000Z" },
          } as never,
          undefined,
        ),
      ),
    ).toThrow(EventRejected);
  });
});
