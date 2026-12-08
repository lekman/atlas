/**
 * The MCP tool that answers a question. An agent's question goes to the
 * question service; any other question's answer becomes a decision.
 */
import { Identifier } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { attempt, changed, refuse, reply } from "./mcp-reply";

const answerInput = {
  questionId: Identifier,
  answer: z
    .string()
    .min(1)
    .max(1000)
    .optional()
    .describe(
      "The answer. For an agent's question that asks one thing, the chosen option or your own words",
    ),
  answers: z
    .record(z.string(), z.string().max(1000))
    .optional()
    .describe(
      "For an agent's question: the answer to each question, keyed by the question's text. Join several options with commas",
    ),
  note: z
    .string()
    .max(2000)
    .optional()
    .describe("For an agent's question: anything else the agent should know"),
  decision: z
    .string()
    .min(1)
    .max(200)
    .optional()
    .describe(
      "The decision as a short title. The question is used when left out",
    ),
};

/** Registers answer_question. */
export function registerAnswerTool(
  server: McpServer,
  { read, record, visible, questions, answerer }: McpContext,
) {
  server.registerTool(
    "answer_question",
    {
      title: "Answer a question",
      description:
        "Answer an open question. An agent's question closes on its first answer, and the answer goes to the asking session as a message; a second answer is refused with when and by whom it was answered. Any other question's answer becomes a decision on what it held up.",
      inputSchema: answerInput,
    },
    ({ questionId, answer, answers, note, decision }) => {
      if (questions?.get(questionId))
        return changed(
          questions.answer(
            questionId,
            {
              ...(answer !== undefined ? { answer } : {}),
              ...(answers ? { answers } : {}),
              ...(note !== undefined ? { note } : {}),
              by: answerer,
            },
            visible,
          ),
        );
      if (answer === undefined) return refuse("an answer is required");
      const question = read().questions.find(
        (candidate) =>
          candidate.id === questionId && visible(candidate.clientId),
      );
      if (!question) return refuse(`no question ${questionId}`);
      return attempt(() =>
        reply({
          recorded: record({
            type: "question-answered",
            questionId,
            answer,
            decision: {
              id: `answered-${questionId}`,
              clientId: question.clientId,
              title: decision ?? question.title.replace(/\?$/, ""),
              decides: question.blocks,
              state: "made",
              classification: question.classification,
              boundary: question.boundary,
            },
          }).sequence,
        }),
      );
    },
  );
}
