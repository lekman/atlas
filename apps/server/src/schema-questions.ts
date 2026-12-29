/**
 * The tables for questions agents ask the person, and their delivery.
 */
import type { AgentQuestion, Classification } from "@atlas/core";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** A send in progress, or a receipt still to copy to its question. */
export const questionSends = sqliteTable("question_sends", {
  questionId: text("question_id").primaryKey(),
  receipt: text({ mode: "json" }).$type<{ id: string; createdAt: string }>(),
});

/**
 * Questions agents asked the person, from the hook that converts
 * `AskUserQuestion` or the ask skill. One row per question, by its own id.
 * A card (a client whose boundary keeps the text in its own tools) has an
 * empty `questions` list and no answers. See `agent-questions.ts`.
 */
const questionColumns = {
  id: text().primaryKey(),
  classification: text().$type<Classification>().notNull(),
  boundary: text().notNull(),
  clientId: text("client_id").notNull(),
  title: text().notNull(),
  cardOnly: integer("card_only", { mode: "boolean" }).notNull(),
  questions: text({ mode: "json" })
    .$type<AgentQuestion["questions"]>()
    .notNull(),
  session: text({ mode: "json" }).$type<AgentQuestion["session"]>().notNull(),
  /** The session's address, kept apart so a session's questions are found by it. */
  sessionAddress: text("session_address").notNull(),
  taskId: text("task_id"),
  link: text(),
  state: text().$type<AgentQuestion["state"]>().notNull(),
  askedAt: text("asked_at").notNull(),
  resolution: text().$type<AgentQuestion["resolution"]>(),
  answers: text({ mode: "json" }).$type<AgentQuestion["answers"]>(),
  note: text(),
  answeredAt: text("answered_at"),
  answeredBy: text("answered_by"),
  messageId: text("message_id"),
  messageSentAt: text("message_sent_at"),
  deliveredAt: text("delivered_at"),
};

/** The questions agents asked the person, with a state and answered-at index. */
export const agentQuestions = sqliteTable(
  "agent_questions",
  questionColumns,
  (table) => [
    index("agent_questions_state_answered_at").on(
      table.state,
      table.answeredAt,
    ),
  ],
);
