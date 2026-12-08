/**
 * The MCP tool that lists open questions: the dataset's questions and the
 * questions agents ask the person, both limited to what the machine sees.
 */
import { Identifier, YOU } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { McpContext } from "./mcp-context";
import { reply } from "./mcp-reply";

/** Registers list_open_questions. */
export function registerOpenQuestionsTool(
  server: McpServer,
  { read, visible, questions }: McpContext,
) {
  server.registerTool(
    "list_open_questions",
    {
      title: "List open questions",
      description:
        "Questions still waiting for an answer, with who must answer and what each one holds up.",
      inputSchema: {
        clientId: Identifier.optional().describe(
          "Only this client's questions",
        ),
      },
      annotations: { readOnlyHint: true },
    },
    ({ clientId }) =>
      reply([
        ...read()
          .questions.filter(
            (question) =>
              question.state === "open" &&
              visible(question.clientId) &&
              (!clientId || question.clientId === clientId),
          )
          .map(({ id, clientId: client, title, blocks, asks }) => ({
            id,
            clientId: client,
            title,
            blocks,
            asks,
            needsYou: asks === YOU,
          })),
        ...(questions?.list({ states: ["open"] }, visible) ?? [])
          .filter((question) => !clientId || question.clientId === clientId)
          .map((question) => ({
            id: question.id,
            kind: "agent",
            clientId: question.clientId,
            title: question.title,
            session: question.session.address,
            ...(question.taskId ? { blocks: question.taskId } : {}),
            asks: YOU,
            needsYou: true,
            cardOnly: question.cardOnly,
            ...(question.link ? { link: question.link } : {}),
            questions: question.questions,
            askedAt: question.askedAt,
          })),
      ]),
  );
}
