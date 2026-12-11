import { describe, expect, test } from "bun:test";
import { AtlasQuestions } from "./atlas-questions";

const CLIENTS = { "halcyon-labs": "halcyon" };

describe("AtlasQuestions.items", () => {
  test("gives an open question in the waiting list's shape, with its choices", () => {
    const got = AtlasQuestions.items(
      [
        {
          id: "q-1",
          clientId: "halcyon-labs",
          session: { address: " macbook:halcyon " },
          askedAt: "2026-12-10T08:00:00Z",
          taskId: "t-9",
          questions: [
            {
              question: "Which  support system?",
              options: [
                {
                  label: "Zendesk (Recommended)",
                  description: " Already  paid for ",
                },
                { label: "Shared inbox" },
                { description: "no label" },
              ],
            },
          ],
        },
      ],
      CLIENTS,
    );
    expect(got).toEqual([
      {
        kind: "atlas",
        id: "q-1",
        ask: "Which support system?",
        worker: "macbook:halcyon",
        customer: "halcyon",
        since: "2026-12-10T08:00:00Z",
        options: [
          {
            label: "Zendesk",
            description: "Already paid for",
            recommended: true,
          },
          { label: "Shared inbox" },
        ],
        ref: "db:t-9",
      },
    ]);
  });

  test("gives a question of several parts its title, and each part its own choices", () => {
    const got = AtlasQuestions.items(
      [
        {
          id: "q-2",
          title: "Depot  move",
          questions: [
            {
              question: "Which depot?",
              header: "Depot",
              options: [{ label: "North" }],
            },
            { question: "When?" },
            "not a part",
          ],
        },
      ],
      {},
    );
    expect(got[0]).toEqual({
      kind: "atlas",
      id: "q-2",
      ask: "Depot move",
      worker: "an agent",
      customer: "other",
      since: null,
      options: [{ label: "North" }],
      parts: [
        {
          question: "Which depot?",
          header: "Depot",
          options: [{ label: "North" }],
        },
        { question: "When?", options: [] },
      ],
    });
  });

  test("leaves out card-only questions, empty ones and anything that is not a question", () => {
    expect(
      AtlasQuestions.items(
        [
          { id: "a", cardOnly: true, questions: [{ question: "x" }] },
          { id: "b", questions: [] },
          { id: "c", questions: [{ question: "  " }] },
          "text",
        ],
        {},
      ),
    ).toEqual([]);
    expect(AtlasQuestions.items({ rows: [] }, {})).toEqual([]);
  });

  test("falls back to the title, and writes a missing id as Python's None", () => {
    const got = AtlasQuestions.items(
      [{ title: "Approve the budget", questions: [{}] }],
      {},
    );
    expect(got[0]).toMatchObject({ id: "None", ask: "Approve the budget" });
  });
});

describe("AtlasQuestions.options", () => {
  test("keeps eight choices, and the label as it was when only (Recommended) was in it", () => {
    const options = Array.from({ length: 10 }, (_, i) => ({
      label: `Option ${i}`,
    }));
    expect(AtlasQuestions.options({ options })).toHaveLength(8);
    expect(
      AtlasQuestions.options({ options: [{ label: "(Recommended)" }] }),
    ).toEqual([{ label: "(Recommended)", recommended: true }]);
  });
});
