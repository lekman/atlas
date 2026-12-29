/** Turns a stored question row into a question, and a question into a row. */
import { AgentQuestion } from "@atlas/core";

import type * as schema from "./schema";

type Row = typeof schema.agentQuestions.$inferSelect;

/** A row as a question, without its columns that are empty or kept apart. */
export function toQuestion(row: Row): AgentQuestion {
  const present = Object.fromEntries(
    Object.entries(row).filter(([, value]) => value !== null),
  );
  const { sessionAddress: _address, ...rest } = present;
  return AgentQuestion.parse(rest);
}

/** A question as a row to insert or write over an open one. */
export function toRow(
  question: AgentQuestion,
): typeof schema.agentQuestions.$inferInsert {
  return {
    id: question.id,
    classification: question.classification,
    boundary: question.boundary,
    clientId: question.clientId,
    title: question.title,
    cardOnly: question.cardOnly,
    questions: question.questions,
    session: question.session,
    sessionAddress: question.session.address,
    taskId: question.taskId ?? null,
    link: question.link ?? null,
    state: question.state,
    askedAt: question.askedAt,
    resolution: question.resolution ?? null,
    answers: question.answers ?? null,
    note: question.note ?? null,
    answeredAt: question.answeredAt ?? null,
    answeredBy: question.answeredBy ?? null,
    messageId: question.messageId ?? null,
    messageSentAt: question.messageSentAt ?? null,
    deliveredAt: question.deliveredAt ?? null,
  };
}
