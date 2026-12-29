import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { eq } from "drizzle-orm";

import { openDatabase } from "./database";
import type { MessageApi } from "./message-api";
import { buildQuestion } from "./question-ask";
import { toQuestion, toRow } from "./question-rows";
import { sendAnswer } from "./question-send";
import * as schema from "./schema";
import { seedDataset } from "./store";

/** A database with one answered question, and that question. */
function answered() {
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
  const row = database.select().from(schema.agentQuestions).get();
  if (!row) throw new Error("no question");
  return { database, question: toQuestion(row) };
}

/** A tasks server that counts sends, or fails each one. */
function messages(fail = false) {
  const sent: string[] = [];
  const api: MessageApi = {
    async send(message) {
      if (fail) throw new Error("offline");
      sent.push(message.to);
      return { id: "m-1", createdAt: "2026-03-12T09:02:00Z" };
    },
    async inbox() {
      return [];
    },
  };
  return { api, sent };
}

describe("sendAnswer", () => {
  test("sends once, copies the receipt to the row and drops the reservation", async () => {
    const { database, question } = answered();
    const { api, sent } = messages();
    await sendAnswer(database, api, () => undefined, question);
    const row = database
      .select()
      .from(schema.agentQuestions)
      .where(eq(schema.agentQuestions.id, question.id))
      .get();
    expect(sent).toEqual(["builder"]);
    expect(row?.messageId).toBe("m-1");
    expect(database.select().from(schema.questionSends).all()).toEqual([]);
  });

  test("a failed send drops the reservation so the next pass retries", async () => {
    const { database, question } = answered();
    const lines: string[] = [];
    await sendAnswer(
      database,
      messages(true).api,
      (line) => lines.push(line),
      question,
    );
    expect(database.select().from(schema.questionSends).all()).toEqual([]);
    expect(lines[0]).toContain("was not sent");
  });

  test("a reservation with no receipt is never sent again", async () => {
    const { database, question } = answered();
    database
      .insert(schema.questionSends)
      .values({ questionId: question.id })
      .run();
    const { api, sent } = messages();
    const lines: string[] = [];
    await sendAnswer(database, api, (line) => lines.push(line), question);
    expect(sent).toEqual([]);
    expect(lines[0]).toContain("check the inbox");
  });
});
