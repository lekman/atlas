/**
 * Delivery of answers: sends each answered question's message to its session
 * through the tasks server, then reads delivery back so the question can
 * move to `delivered`.
 */
import { type AgentQuestion, markDelivered } from "@atlas/core";
import { and, asc, eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { MessageApi } from "./message-api";
import {
  commitWithEvent,
  questionEvent,
  type RecordEvent,
} from "./question-record";
import { toQuestion } from "./question-rows";
import { failureName, sendAnswer } from "./question-send";

export { failureName };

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
  const { database, messages, log } = context;
  if (messages)
    for (const question of answered.filter((item) => !item.messageId)) {
      try {
        await sendAnswer(database, messages, log, question);
      } catch (error) {
        log(
          `question ${question.id}: send state not saved (${failureName(error)})`,
        );
      }
    }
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
