/**
 * Delivery of answers: sends each answered question's message to its session
 * through the tasks server, then reads delivery back so the question can
 * move to `delivered`.
 */
import { type AgentQuestion, deliveryText, markDelivered } from "@atlas/core";
import { and, asc, eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { MessageApi } from "./message-api";
import {
  commitWithEvent,
  questionEvent,
  type RecordEvent,
} from "./question-record";
import { toQuestion } from "./question-rows";
import * as schema from "./schema";

const table = schema.agentQuestions;

/** What a delivery pass needs. Without `messages` answers are kept, never sent. */
export interface DeliveryContext {
  database: AtlasDatabase;
  record: RecordEvent;
  messages?: MessageApi;
  log: (line: string) => void;
}

/** An instant one second before `instant`, in the form the tasks server takes. */
function secondBefore(instant: string): string {
  return new Date(new Date(instant).getTime() - 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");
}

/** A short, safe reason to put in a log line. */
export function failureName(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 120) : "unknown";
}

/** Sends one answered question's message and keeps its id. A failure is logged. */
async function sendAnswer(context: DeliveryContext, question: AgentQuestion) {
  const { database, messages, log } = context;
  if (!messages) return;
  try {
    const message = await messages.send({
      to: question.session.address,
      clientId: question.clientId,
      text: deliveryText(question),
    });
    database
      .update(table)
      .set({ messageId: message.id, messageSentAt: message.createdAt })
      .where(eq(table.id, question.id))
      .run();
  } catch (error) {
    log(
      `question ${question.id}: the answer was not sent (${failureName(error)})`,
    );
  }
}

/** Reads delivery back for the answered questions of one session. */
async function readBack(
  context: DeliveryContext,
  address: string,
  waiting: AgentQuestion[],
) {
  const { database, record, messages, log } = context;
  if (!messages) return;
  const since = waiting
    .map((question) => question.messageSentAt ?? question.answeredAt ?? "")
    .sort()[0];
  if (!since) return;
  let inbox: { id: string; deliveredAt?: string }[];
  try {
    inbox = await messages.inbox(address, secondBefore(since));
  } catch (error) {
    log(
      `questions for ${address}: delivery was not read (${failureName(error)})`,
    );
    return;
  }
  const deliveredAt = new Map(
    inbox.flatMap((message) =>
      message.deliveredAt ? [[message.id, message.deliveredAt] as const] : [],
    ),
  );
  for (const question of waiting) {
    const at = question.messageId
      ? deliveredAt.get(question.messageId)
      : undefined;
    const next = at ? markDelivered(question, at) : null;
    if (!next) continue;
    commitWithEvent(
      database,
      record,
      questionEvent(next, "delivered"),
      () =>
        database
          .update(table)
          .set({ state: "delivered", deliveredAt: next.deliveredAt ?? null })
          .where(and(eq(table.id, question.id), eq(table.state, "answered")))
          .returning({ id: table.id })
          .all().length,
    );
  }
}

/** The answered questions, oldest answer first. */
function answeredQuestions(database: AtlasDatabase): AgentQuestion[] {
  return database
    .select()
    .from(table)
    .where(eq(table.state, "answered"))
    .orderBy(asc(table.answeredAt))
    .all()
    .map(toQuestion);
}

/** One delivery pass: sends the answers not yet sent, then reads delivery back. */
export async function deliveryPass(context: DeliveryContext): Promise<void> {
  const answered = answeredQuestions(context.database);
  for (const question of answered.filter((item) => !item.messageId))
    await sendAnswer(context, question);
  const bySession = new Map<string, AgentQuestion[]>();
  for (const question of answeredQuestions(context.database)) {
    if (!question.messageId) continue;
    const list = bySession.get(question.session.address) ?? [];
    list.push(question);
    bySession.set(question.session.address, list);
  }
  for (const [address, waiting] of bySession)
    await readBack(context, address, waiting);
}
