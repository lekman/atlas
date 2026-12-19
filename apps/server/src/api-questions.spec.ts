// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import type { AgentQuestionInput } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { createQuestionService, type QuestionService } from "./agent-questions";
import {
  digest,
  everything,
  listQuestions,
  questionAction,
  questionDigestEntry,
} from "./api-questions";
import type { BackupWatcher } from "./backup-watcher";
import { openDatabase } from "./database";
import type { Dispatcher } from "./dispatcher";
import type { Caller } from "./identity";
import { appendEvent, seedDataset } from "./store";

const asked: AgentQuestionInput = {
  session: { address: "halcyon-builder", account: "ultra-a", host: "studio" },
  clientId: "halcyon",
  taskId: "cut-over",
  questions: [
    {
      question: "Which region should the cut-over use?",
      options: [{ label: "West" }, { label: "North" }],
    },
  ],
};
const person: Caller = { kind: "person", login: "someone@example.com" };

let questions: QuestionService;
let id: string;

beforeEach(() => {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  questions = createQuestionService({
    database,
    record: (event) => appendEvent(database, event),
  });
  const change = questions.ask(asked, sampleDataset, everything);
  if (!("question" in change)) throw new Error("the question was refused");
  id = change.question.id;
});

const post = (body: unknown) =>
  new Request(`http://atlas.test/api/questions/${id}/answer`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("questionAction", () => {
  test("answers once, by the caller, and a second answer is a 409", async () => {
    const first = await questionAction(
      questions,
      post({ answer: "West" }),
      id,
      "answer",
      person,
    );
    expect(first.status).toBe(200);
    expect((await first.json()).answeredBy).toBe("someone@example.com");
    const second = await questionAction(
      questions,
      post({ answer: "North" }),
      id,
      "answer",
      person,
    );
    expect(second.status).toBe(409);
  });

  test("a body that does not match is a 400, and a missing question a 404", async () => {
    expect(
      (await questionAction(questions, post({ x: 1 }), id, "close", person))
        .status,
    ).toBe(400);
    expect(
      (
        await questionAction(
          questions,
          post({ resolution: "withdrawn" }),
          "q-missing",
          "close",
          person,
        )
      ).status,
    ).toBe(404);
  });
});

describe("listQuestions and digest", () => {
  test("lists by state, and ignores a state it does not know", async () => {
    const list = (query: string) =>
      listQuestions(
        questions,
        new URL(`http://atlas.test/api/questions${query}`),
      ).json();
    expect(await list("?state=open,nonsense")).toHaveLength(1);
    expect(await list("?state=answered")).toHaveLength(0);
    expect(await list("")).toHaveLength(1);
  });

  test("puts open questions first, then idle agents, a failing backup, then alerts", async () => {
    const alert = {
      repository: "example/app",
      number: 7,
      url: "https://example.com/7",
      alertType: null,
      severity: null,
      decidedAt: "2026-03-12T09:00:00Z",
    };
    const dispatcher = { digest: () => [alert] } as unknown as Dispatcher;
    const backup = {
      digest: () => [{ kind: "backup", since: alert.decidedAt, text: "x" }],
    } as unknown as BackupWatcher;
    const entries = await digest(questions, { dispatcher, backup }).json();
    expect(entries.map((entry: { kind: string }) => entry.kind)).toEqual([
      "question",
      "backup",
      "alert",
    ]);
    expect(entries[0]).toEqual(
      JSON.parse(JSON.stringify(questionDigestEntry(questions.get(id)!))),
    );
  });
});
