/**
 * Sends one answered question's message at most once. The send is reserved
 * in `question_sends` before the call, and the receipt is kept there until
 * the question row holds it, so a failed update or a restart never sends the
 * answer again.
 */
import { type AgentQuestion, deliveryText } from "@atlas/core";
import { eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { MessageApi } from "./message-api";
import * as schema from "./schema";

const table = schema.agentQuestions;
const sends = schema.questionSends;

/** A short, safe reason to put in a log line. */
export function failureName(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 120) : "unknown";
}

/** Sends a question's answer and copies its receipt to the row. Failures are logged. */
export async function sendAnswer(
  database: AtlasDatabase,
  messages: MessageApi,
  log: (line: string) => void,
  question: AgentQuestion,
): Promise<void> {
  const key = eq(sends.questionId, question.id);
  const claimed = database
    .insert(sends)
    .values({ questionId: question.id })
    .onConflictDoNothing()
    .returning({ id: sends.questionId })
    .get();
  let receipt = database.select().from(sends).where(key).get()?.receipt;
  if (claimed) {
    try {
      receipt = await messages.send({
        to: question.session.address,
        clientId: question.clientId,
        text: deliveryText(question),
      });
    } catch (error) {
      database.delete(sends).where(key).run();
      log(
        `question ${question.id}: the answer was not sent (${failureName(error)})`,
      );
      return;
    }
    // Keep the receipt across a failed update or a restart.
    database.update(sends).set({ receipt }).where(key).run();
  }
  if (!receipt) {
    // A crash during the call leaves its outcome unknown, so nothing is resent.
    log(`question ${question.id}: check the inbox before resending`);
    return;
  }
  const { id, createdAt } = receipt;
  database.transaction((transaction) => {
    transaction
      .update(table)
      .set({ messageId: id, messageSentAt: createdAt })
      .where(eq(table.id, question.id))
      .run();
    transaction.delete(sends).where(key).run();
  });
}
