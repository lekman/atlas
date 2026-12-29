import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { createQuestionService } from "./agent-questions";
import { openDatabase } from "./database";
import { appendEvent, listEvents, seedDataset } from "./store";

const asked = {
  session: { address: "builder", account: "a", host: "studio" },
  clientId: "halcyon",
  questions: [{ question: "Which?", options: [{ label: "West" }] }],
};

/** A service over a seeded in-memory database, with no tasks server. */
function setup() {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  const service = createQuestionService({
    database,
    record: (event, afterCommit) => {
      const stored = appendEvent(database, event);
      for (const notify of afterCommit ?? []) notify();
      return stored;
    },
    newId: () => "q-1",
    log: () => undefined,
  });
  return { database, service };
}

describe("question service", () => {
  test("a question is stored open, answered once, and refused a second time", () => {
    const { database, service } = setup();
    service.ask(asked, sampleDataset, () => true);
    expect(service.get("q-1")?.state).toBe("open");
    expect(service.list({ states: ["open"] }, () => true)).toHaveLength(1);
    const first = service.answer(
      "q-1",
      { answer: "West", by: "you" },
      () => true,
    );
    expect("question" in first).toBe(true);
    const second = service.answer(
      "q-1",
      { answer: "North", by: "you" },
      () => true,
    );
    expect("refusal" in second).toBe(true);
    expect(listEvents(database)).toHaveLength(2);
  });

  test("an unknown or hidden question is missing", () => {
    const { service } = setup();
    expect(
      service.answer("q-9", { answer: "x", by: "you" }, () => true),
    ).toEqual({
      refusal: { reason: "missing", message: "no question q-9" },
    });
  });
});
