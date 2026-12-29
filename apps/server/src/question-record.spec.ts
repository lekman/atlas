import { describe, expect, test } from "bun:test";
import type { AgentQuestion, AtlasEvent } from "@atlas/core";

import { openDatabase } from "./database";
import { commitWithEvent, questionEvent } from "./question-record";

const question = {
  id: "q-1",
  clientId: "halcyon",
  session: { address: "builder" },
} as AgentQuestion;

describe("question events", () => {
  test("an answered question says it is sending", () => {
    expect(questionEvent(question, "answered")).toMatchObject({
      type: "agent-question",
      phase: "answered",
      text: "Answered; sending to builder",
    });
  });

  test("a withdrawn question says so", () => {
    const withdrawn = { ...question, resolution: "withdrawn" } as AgentQuestion;
    expect(questionEvent(withdrawn, "answered").type).toBe("agent-question");
    expect(
      (questionEvent(withdrawn, "answered") as { text: string }).text,
    ).toBe("Withdrawn; telling builder");
  });

  test("a delivered answer names its session", () => {
    expect(
      (questionEvent(question, "delivered") as { text: string }).text,
    ).toBe("Answer delivered to builder");
  });
});

describe("commitWithEvent", () => {
  const event = questionEvent(question, "answered");

  test("records the event and notifies after the write", () => {
    const database = openDatabase(":memory:");
    const recorded: AtlasEvent[] = [];
    const notified: string[] = [];
    const changed = commitWithEvent(
      database,
      (next, afterCommit) => {
        recorded.push(next);
        afterCommit?.push(() => notified.push("sent"));
      },
      event,
      () => 1,
    );
    expect(changed).toBe(true);
    expect(recorded).toEqual([event]);
    expect(notified).toEqual(["sent"]);
  });

  test("records nothing when the write changed no row", () => {
    const database = openDatabase(":memory:");
    const recorded: AtlasEvent[] = [];
    const changed = commitWithEvent(
      database,
      (next) => recorded.push(next),
      event,
      () => 0,
    );
    expect(changed).toBe(false);
    expect(recorded).toEqual([]);
  });
});
