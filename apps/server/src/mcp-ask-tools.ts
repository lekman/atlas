/**
 * The MCP tools an agent uses to ask the person: ask a question, and close
 * one without an answer here.
 */
import { AgentQuestionInput, Identifier } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { changed, refuse } from "./mcp-reply";

/** Registers ask_question and close_question. */
export function registerAskTools(server: McpServer, context: McpContext) {
  registerAskQuestion(server, context);
  registerCloseQuestion(server, context);
}

function registerAskQuestion(
  server: McpServer,
  { read, visible, questions }: McpContext,
) {
  server.registerTool(
    "ask_question",
    {
      title: "Ask the person",
      description:
        "Ask the person one to four questions, in the shape AskUserQuestion takes. Returns at once with the question id; do not wait. The answer comes back to your session as a message to session.address. For a client whose boundary keeps the text in its own tools, set cardOnly with a title written for outside use, the task id and no questions.",
      inputSchema: AgentQuestionInput.shape,
    },
    (input) => {
      if (!questions) return refuse("questions are off on this server");
      return changed(questions.ask(input, read(), visible), (question) => ({
        questionId: question.id,
        state: question.state,
        cardOnly: question.cardOnly,
        ...(question.link ? { link: question.link } : {}),
      }));
    },
  );
}

function registerCloseQuestion(
  server: McpServer,
  { visible, questions, answerer }: McpContext,
) {
  server.registerTool(
    "close_question",
    {
      title: "Close a question",
      description:
        "Close an agent's question without answering it here: answered-elsewhere when a card was answered in the client's own tools, or withdrawn. The asking session is told.",
      inputSchema: {
        questionId: Identifier,
        resolution: z.enum(["answered-elsewhere", "withdrawn"]),
        note: z.string().max(2000).optional(),
      },
    },
    ({ questionId, resolution, note }) => {
      if (!questions) return refuse("questions are off on this server");
      return changed(
        questions.close(
          questionId,
          { resolution, ...(note !== undefined ? { note } : {}), by: answerer },
          visible,
        ),
      );
    },
  );
}
