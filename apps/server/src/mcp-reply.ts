/**
 * How an MCP tool answers: a reply as JSON text, or a refusal the agent can
 * read as a tool error.
 */
import type { AgentQuestion, QuestionChange } from "@atlas/core";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { EventRejected } from "./store";

/** A value as the tool's reply, written as indented JSON. */
export function reply(value: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  };
}

/** A refusal as a tool error, with the message as its text. */
export function refuse(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

/** A question change as a reply, or its refusal as a tool error. */
export function changed(
  change: QuestionChange,
  shape: (question: AgentQuestion) => unknown = (question) => ({
    questionId: question.id,
    state: question.state,
  }),
): CallToolResult {
  return "refusal" in change
    ? refuse(change.refusal.message)
    : reply(shape(change.question));
}

/** Runs a write, turning a refused event into a tool error the agent can read. */
export function attempt(write: () => CallToolResult): CallToolResult {
  try {
    return write();
  } catch (error) {
    if (error instanceof EventRejected) return refuse(error.message);
    throw error;
  }
}
