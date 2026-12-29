/** The tasks server's messages, which carry each answer back to its session. */
import { callTool, type HttpConnection } from "./dispatcher-connections";

/** The tasks server's messages, as the questions need them. */
export interface MessageApi {
  send(message: {
    to: string;
    clientId: string;
    text: string;
  }): Promise<{ id: string; createdAt: string }>;
  /** Messages to a session created after `since`, with their delivery time when delivered. */
  inbox(
    to: string,
    since: string,
  ): Promise<{ id: string; deliveredAt?: string }[]>;
}

/** The messages API through the tasks MCP server's HTTP endpoint. */
export function tasksMessages(
  connection: HttpConnection,
  by = "atlas",
): MessageApi {
  return {
    async send({ to, clientId, text }) {
      const answer = (await callTool(connection, "message_send", {
        by,
        to,
        clientId,
        text,
      })) as { id?: unknown; createdAt?: unknown };
      if (
        typeof answer?.id !== "string" ||
        typeof answer.createdAt !== "string"
      )
        throw new Error("message_send gave no id");
      return { id: answer.id, createdAt: answer.createdAt };
    },
    async inbox(to, since) {
      const answer = await callTool(connection, "message_inbox", {
        to,
        since,
        limit: 200,
      });
      // The tasks server answers `{ messages: [...] }`; a bare list is read too.
      const messages = Array.isArray(answer)
        ? answer
        : (answer as { messages?: unknown } | null)?.messages;
      if (!Array.isArray(messages)) return [];
      return messages
        .filter(
          (message): message is { id: string; deliveredAt?: unknown } =>
            typeof message?.id === "string",
        )
        .map((message) => ({
          id: message.id,
          ...(typeof message.deliveredAt === "string"
            ? { deliveredAt: message.deliveredAt }
            : {}),
        }));
    },
  };
}
