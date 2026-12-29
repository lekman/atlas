/**
 * Questions agents ask the person, kept in SQLite, and the delivery of each
 * answer back to the session that asked.
 *
 * - A question is stored `open` and recorded as a question signal.
 * - The first answer (or close) moves it to `answered` and records an
 *   `agent-question` event. Every later answer is refused with when and by
 *   whom it was settled. The write only changes a row that is still open, so
 *   two answers can never both win.
 * - A delivery pass sends each answered question's message to the session's
 *   address through the tasks server, then reads the tasks server back: once
 *   the session's delivery hook has marked the message delivered, the
 *   question moves to `delivered`. A message that could not be sent is sent
 *   on the next pass.
 *
 * The rules themselves are pure, in `@atlas/core` (`agent-questions.ts`).
 * The row mapping, the events, the delivery and the asking each have a file.
 */
import {
  answerAgentQuestion,
  closeAgentQuestion,
  type QuestionChange,
} from "@atlas/core";

import { askQuestion, questionId } from "./question-ask";
import type { DeliveryContext } from "./question-delivery";
import { getQuestion, listQuestions } from "./question-read";
import { createDeliveryScheduler } from "./question-scheduler";
import type {
  QuestionService,
  QuestionServiceOptions,
} from "./question-service-types";
import { missingQuestion, settleQuestion } from "./question-settle";

export { type MessageApi, tasksMessages } from "./message-api";
export type { ClientFilter } from "./question-ask";
export type {
  QuestionService,
  QuestionServiceOptions,
} from "./question-service-types";

/** Creates the question service over `database`. */
export function createQuestionService(
  options: QuestionServiceOptions,
): QuestionService {
  const { database, record, messages, now = () => new Date() } = options;
  const log = options.log ?? ((line: string) => console.error(line));
  const context: DeliveryContext = {
    database,
    record,
    log,
    ...(messages ? { messages } : {}),
  };
  const scheduler = createDeliveryScheduler(context);

  const get = (id: string) => getQuestion(database, id);

  /** Settles a question, and starts delivering its answer when it was written. */
  function settle(id: string, change: QuestionChange): QuestionChange {
    const result = settleQuestion(database, record, id, change);
    if (!("refusal" in result)) void scheduler.deliver();
    return result;
  }

  const service: QuestionService = {
    ask(input, dataset, canSee) {
      const at = now();
      const id = options.newId?.() ?? questionId(at);
      return askQuestion(database, record, at, id, input, dataset, canSee);
    },
    answer(id, input, canSee) {
      const current = get(id);
      if (!current || !canSee(current.clientId)) return missingQuestion(id);
      return settle(id, answerAgentQuestion(current, input, now()));
    },
    close(id, input, canSee) {
      const current = get(id);
      if (!current || !canSee(current.clientId)) return missingQuestion(id);
      return settle(id, closeAgentQuestion(current, input, now()));
    },
    get,
    list: ({ states }, canSee) => listQuestions(database, states, canSee),
    ...scheduler,
  };
  return service;
}
