/** Builds a new question from what an agent asked, and the event that records it. */
import {
  type AgentQuestionInput,
  type AtlasEvent,
  type Dataset,
  homeOf,
  newAgentQuestion,
  type QuestionChange,
} from "@atlas/core";

import type { AtlasDatabase } from "./database";
import { commitWithEvent, type RecordEvent } from "./question-record";
import { toRow } from "./question-rows";
import * as schema from "./schema";

/** Whether the caller may see a client. */
export type ClientFilter = (clientId: string) => boolean;

/** A question id: `q-`, the time in base 36 and 8 random characters. */
export function questionId(now: Date): string {
  const random = crypto.getRandomValues(new Uint8Array(5));
  const tail = Array.from(random, (byte) => byte.toString(36).padStart(2, "0"))
    .join("")
    .slice(0, 8);
  return `q-${now.getTime().toString(36)}-${tail}`;
}

/**
 * The new question, or why it is refused, and the signal event to record
 * with it. A card-only question about a task with an https tracker link
 * takes that link when the agent gave none.
 */
export function buildQuestion(
  input: AgentQuestionInput,
  dataset: Dataset,
  canSee: ClientFilter,
  at: Date,
  id: string,
): { change: QuestionChange; event?: AtlasEvent } {
  const clientId = input.clientId ?? homeOf(dataset).id;
  const client = dataset.clients.find((candidate) => candidate.id === clientId);
  if (!client || !canSee(client.id))
    return {
      change: {
        refusal: { reason: "missing", message: `no client ${clientId}` },
      },
    };
  const task = input.taskId
    ? dataset.items.find((item) => item.id === input.taskId)
    : undefined;
  const link =
    input.link ??
    (input.cardOnly && task?.tracker?.url.startsWith("https://")
      ? task.tracker.url
      : undefined);
  const change = newAgentQuestion(
    { ...input, clientId, ...(link ? { link } : {}) },
    { classification: client.classification, boundary: client.boundary },
    { id, now: at },
  );
  if ("refusal" in change) return { change };
  const question = change.question;
  return {
    change,
    event: {
      type: "signal",
      source: "claude",
      key: `claude:question:${question.id}`,
      kind: "question",
      event: "asked",
      questionId: question.id,
      session: question.session.address,
      cardOnly: question.cardOnly,
      client: question.clientId,
      recordIds: question.taskId ? [question.taskId] : [],
      at: question.askedAt,
      text: question.title,
    },
  };
}

/** Builds the question and, when it is accepted, stores it with its signal event. */
export function askQuestion(
  database: AtlasDatabase,
  record: RecordEvent,
  at: Date,
  id: string,
  input: AgentQuestionInput,
  dataset: Dataset,
  canSee: ClientFilter,
): QuestionChange {
  const { change, event } = buildQuestion(input, dataset, canSee, at, id);
  if (!event || "refusal" in change) return change;
  const question = change.question;
  commitWithEvent(database, record, event, () => {
    database.insert(schema.agentQuestions).values(toRow(question)).run();
    return 1;
  });
  return change;
}
