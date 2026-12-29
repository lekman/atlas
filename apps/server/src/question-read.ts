/** Reads stored questions. */
import type { AgentQuestion, AgentQuestionState } from "@atlas/core";
import { asc, eq, inArray } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { ClientFilter } from "./question-ask";
import { toQuestion } from "./question-rows";
import * as schema from "./schema";

const table = schema.agentQuestions;

/** One question by its id, or nothing. */
export function getQuestion(
  database: AtlasDatabase,
  id: string,
): AgentQuestion | undefined {
  const row = database.select().from(table).where(eq(table.id, id)).get();
  return row ? toQuestion(row) : undefined;
}

/** The questions in the given states (all when none), oldest first, that the caller may see. */
export function listQuestions(
  database: AtlasDatabase,
  states: AgentQuestionState[] | undefined,
  canSee: ClientFilter,
): AgentQuestion[] {
  return database
    .select()
    .from(table)
    .where(states?.length ? inArray(table.state, states) : undefined)
    .orderBy(asc(table.askedAt))
    .all()
    .map(toQuestion)
    .filter((question) => canSee(question.clientId));
}
