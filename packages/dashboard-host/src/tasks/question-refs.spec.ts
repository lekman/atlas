import { describe, expect, test } from "bun:test";

import { QuestionRefs } from "./question-refs";

describe("QuestionRefs", () => {
  test("finds open questions at any date and closed ones from the last two weeks", async () => {
    const asked: Record<string, unknown>[] = [];
    const refs = await QuestionRefs.of(
      async (args) => {
        asked.push(args);
        return args.states ? [{ id: "q2" }] : [{ id: "q1" }];
      },
      "kestrel",
      "2026-10-19",
    );
    expect([...refs]).toEqual(["db:q1", "db:q2"]);
    expect(asked).toEqual([
      { clientId: "kestrel", limit: 200, text: "A to-do for" },
      {
        clientId: "kestrel",
        limit: 200,
        text: "A to-do for",
        states: ["done", "dropped"],
        scheduledFrom: "2026-10-05",
      },
    ]);
  });
});
