import { beforeEach, expect, test } from "bun:test";
import type { AgentQuestionInput } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { createQuestionService, type MessageApi } from "./agent-questions";
import { type AtlasDatabase, openDatabase } from "./database";
import { appendEvent, seedDataset } from "./index";
import { QuestionRelay } from "./question-relay";

let database: AtlasDatabase;
let sent: { to: string; clientId: string; text: string }[];
let fails: boolean;

/** A tasks server in memory that tells Commander about new questions. */
const messages: MessageApi = {
  async send(message) {
    if (fails) throw new Error("the tasks API answered HTTP 503");
    sent.push(message);
    return { id: `m-${sent.length}`, createdAt: "2026-03-12T09:00:00Z" };
  },
  async inbox() {
    return [];
  },
};

const asked: AgentQuestionInput = {
  session: { address: "halcyon-builder" },
  clientId: "halcyon",
  taskId: "cut-over",
  questions: [
    {
      question: "Which region should the cut-over use?",
      options: [{ label: "West", description: "Faster" }, { label: "North" }],
    },
  ],
};

function service() {
  let next = 0;
  const inner = createQuestionService({
    database,
    record: (event) => appendEvent(database, event, new Date()),
    messages,
    newId: () => `q-${++next}`,
    log: () => undefined,
  });
  return QuestionRelay.wrap(inner, {
    database,
    messages,
    to: "commander",
    log: () => undefined,
  });
}

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  sent = [];
  fails = false;
});

test("a new question reaches Commander once, with its options and how to answer", async () => {
  const questions = service();
  questions.ask(asked, sampleDataset, () => true);
  await questions.deliver();
  await questions.deliver();
  expect(sent).toHaveLength(1);
  expect(sent[0]?.to).toBe("commander");
  expect(sent[0]?.text).toContain("Question q-1 from session halcyon-builder");
  expect(sent[0]?.text).toContain("   - West: Faster");
  expect(sent[0]?.text).toContain('answer_question tool: questionId "q-1"');
});

test("a question Commander could not be told about is sent on the next pass", async () => {
  const questions = service();
  fails = true;
  questions.ask(asked, sampleDataset, () => true);
  await questions.deliver();
  expect(sent).toHaveLength(0);
  fails = false;
  await questions.deliver();
  expect(sent).toHaveLength(1);
});

test("an answered question is not sent to Commander", async () => {
  const questions = service();
  fails = true;
  questions.ask(asked, sampleDataset, () => true);
  await questions.deliver();
  fails = false;
  questions.answer("q-1", { answer: "West", by: "tobias" }, () => true);
  await questions.deliver();
  expect(sent.map((message) => message.to)).toEqual(["halcyon-builder"]);
});

test("the relay is on only when the messages name a session", () => {
  expect(QuestionRelay.target(undefined)).toBeUndefined();
  expect(QuestionRelay.target(messages)).toBeUndefined();
  expect(
    QuestionRelay.target({ ...messages, relayTo: "commander" } as MessageApi),
  ).toBe("commander");
});

test("a question Commander was sent is recorded, and the question row is untouched", async () => {
  const questions = service();
  questions.ask(asked, sampleDataset, () => true);
  await questions.deliver();
  expect(QuestionRelay.relayed(database, "q-1")).toBe(true);
  expect(questions.get("q-1")?.state).toBe("open");
});

test("a pass that fails does not stop the passes after it", async () => {
  const inner = createQuestionService({
    database,
    record: (event) => appendEvent(database, event, new Date()),
    messages,
    newId: () => "q-1",
    log: () => undefined,
  });
  let broken = true;
  const questions = QuestionRelay.wrap(
    {
      ...inner,
      get: (id) => {
        if (broken) throw new Error("the database is locked");
        return inner.get(id);
      },
    },
    { database, messages, to: "commander", log: () => undefined },
  );
  questions.ask(asked, sampleDataset, () => true);
  await questions.deliver();
  expect(sent).toHaveLength(0);
  broken = false;
  await questions.deliver();
  expect(sent).toHaveLength(1);
});
