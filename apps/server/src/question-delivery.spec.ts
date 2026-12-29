import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import type { MessageApi } from "./message-api";
import { buildQuestion } from "./question-ask";
import { deliveryPass, failureName } from "./question-delivery";
import { toRow } from "./question-rows";
import * as schema from "./schema";
import { appendEvent, seedDataset } from "./store";

/** A database holding one answered question that nothing has sent yet. */
function answeredDatabase() {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  const { change } = buildQuestion(
    {
      session: { address: "builder", account: "a", host: "studio" },
      clientId: "halcyon",
      questions: [{ question: "Which?", options: [{ label: "West" }] }],
    },
    sampleDataset,
    () => true,
    new Date("2026-03-12T09:00:00.000Z"),
    "q-1",
  );
  if ("refusal" in change) throw new Error(change.refusal.message);
  database
    .insert(schema.agentQuestions)
    .values({
      ...toRow(change.question),
      state: "answered",
      resolution: "answered",
      answeredAt: "2026-03-12T09:01:00.000Z",
      answeredBy: "you",
      answers: { "Which?": "West" },
    })
    .run();
  return database;
}

describe("delivery", () => {
  test("sends the answer once, then marks it delivered when read back", async () => {
    const database = answeredDatabase();
    const sent: string[] = [];
    let deliveredAt: string | undefined;
    const messages: MessageApi = {
      async send(message) {
        sent.push(message.to);
        return { id: "m-1", createdAt: "2026-03-12T09:02:00Z" };
      },
      async inbox() {
        return [{ id: "m-1", ...(deliveredAt ? { deliveredAt } : {}) }];
      },
    };
    const context = {
      database,
      record: (event: Parameters<typeof appendEvent>[1]) =>
        appendEvent(database, event),
      messages,
      log: () => undefined,
    };
    await deliveryPass(context);
    expect(sent).toEqual(["builder"]);
    const state = () =>
      database.select().from(schema.agentQuestions).get()?.state;
    expect(state()).toBe("answered");
    deliveredAt = "2026-03-12T09:03:00Z";
    await deliveryPass(context);
    expect(sent).toEqual(["builder"]);
    expect(state()).toBe("delivered");
  });

  test("a failed send is logged and left for the next pass", async () => {
    const database = answeredDatabase();
    const lines: string[] = [];
    await deliveryPass({
      database,
      record: () => undefined,
      messages: {
        async send() {
          throw new Error("503");
        },
        async inbox() {
          return [];
        },
      },
      log: (line) => lines.push(line),
    });
    expect(lines).toEqual(["question q-1: the answer was not sent (503)"]);
  });

  test("failureName shortens an error and hides anything else", () => {
    expect(failureName(new Error("x".repeat(200)))).toHaveLength(120);
    expect(failureName("secret")).toBe("unknown");
  });
});
