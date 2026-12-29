/** Writes a settled question over a row that is still open. */
import { type QuestionChange, settledRefusal } from "@atlas/core";
import { and, eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import { getQuestion } from "./question-read";
import {
  commitWithEvent,
  questionEvent,
  type RecordEvent,
} from "./question-record";
import { toRow } from "./question-rows";
import * as schema from "./schema";

const table = schema.agentQuestions;

/** The refusal for a question that does not exist. */
export function missingQuestion(id: string): QuestionChange {
  return { refusal: { reason: "missing", message: `no question ${id}` } };
}

/**
 * Writes `change` over question `id` and records the event, when the row is
 * still open. When another answer won, returns the refusal that says when
 * and by whom the question was settled.
 */
export function settleQuestion(
  database: AtlasDatabase,
  record: RecordEvent,
  id: string,
  change: QuestionChange,
): QuestionChange {
  if ("refusal" in change) return change;
  const written = commitWithEvent(
    database,
    record,
    questionEvent(change.question, "answered"),
    () =>
      database
        .update(table)
        .set(toRow(change.question))
        .where(and(eq(table.id, id), eq(table.state, "open")))
        .returning({ id: table.id })
        .all().length,
  );
  if (written) return change;
  const current = getQuestion(database, id);
  return current ? settledRefusal(current) : missingQuestion(id);
}
