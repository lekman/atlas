import { expect, test } from "bun:test";

import type { AgentQuestion } from "./agent-questions";
import { QuestionRelayText } from "./question-relay";

const base: AgentQuestion = {
  id: "q-1",
  classification: "internal",
  boundary: "halcyon",
  clientId: "halcyon",
  title: "Which region should the cut-over use?",
  cardOnly: false,
  questions: [
    {
      question: "Which region should the cut-over use?",
      header: "Region",
      options: [{ label: "West", description: "Faster" }, { label: "North" }],
    },
    {
      question: "Which checks run first?",
      options: [{ label: "Smoke" }, { label: "Load" }],
      multiSelect: true,
    },
  ],
  session: { address: "halcyon-builder" },
  taskId: "cut-over",
  state: "open",
  askedAt: "2026-03-12T09:00:00.000Z",
};

test("a question carries each part, its options and how to answer", () => {
  expect(QuestionRelayText.of(base)).toBe(
    [
      "Question q-1 from session halcyon-builder (client halcyon, task cut-over):",
      "1. [Region] Which region should the cut-over use?",
      "   - West: Faster",
      "   - North",
      "2. Which checks run first?",
      "   - Smoke",
      "   - Load",
      "   (several may be chosen)",
      `Answer with Atlas's answer_question tool: questionId "q-1", \`answers\` keyed by each question's text. The first answer wins, and it goes back to the asking session.`,
    ].join("\n"),
  );
});

test("a card carries its title and link, and no question text", () => {
  const card: AgentQuestion = {
    ...base,
    cardOnly: true,
    title: "A question waits on the ticket",
    questions: [],
    link: "https://tracker.example.com/HAL-12",
  };
  const text = QuestionRelayText.of(card);
  expect(text).toContain("Card-only question q-1");
  expect(text).toContain("A question waits on the ticket");
  expect(text).toContain("https://tracker.example.com/HAL-12");
  expect(text).toContain('resolution "answered-elsewhere"');
  expect(text).not.toContain("region");
});
