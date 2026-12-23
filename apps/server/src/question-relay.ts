/**
 * Tells Commander about each new agent question, through the tasks
 * server's messages, so no question waits where the person no longer
 * looks. A question that could not be sent is sent on the next pass, and
 * a question answered first is never sent.
 */
import { QuestionRelayText } from "@atlas/core";
import { asc, eq, sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

import type { MessageApi, QuestionService } from "./agent-questions";
import type { AtlasDatabase } from "./database";
import { agentQuestions } from "./schema";

/** When Commander was sent each question. Read by `drizzle.config.ts` beside `schema.ts`. */
export const questionRelays = sqliteTable("question_relays", {
  questionId: text("question_id").primaryKey(),
  /** When the message went out, ISO 8601. */
  relayedAt: text("relayed_at").notNull(),
});

/** The messages API with the session told about every new question. */
export interface RelayingMessages extends MessageApi {
  /** The session address told about every new question, such as `commander`. */
  relayTo?: string;
}

/** What the relay needs besides the question service. */
export interface QuestionRelayOptions {
  database: AtlasDatabase;
  messages: MessageApi;
  /** The session address told, such as `commander`. */
  to: string;
  now?: () => Date;
  log?: (line: string) => void;
}

/** Sends each open question that Commander has not been sent yet. */
export class QuestionRelay {
  /** The address to tell, when `messages` names one. */
  static target(messages: MessageApi | undefined): string | undefined {
    const to = (messages as RelayingMessages | undefined)?.relayTo;
    return typeof to === "string" && to ? to : undefined;
  }

  /**
   * The service, telling Commander after each question asked and on each
   * delivery pass. Everything else is the service's own.
   */
  static wrap(
    service: QuestionService,
    options: QuestionRelayOptions,
  ): QuestionService {
    // One pass at a time, so a question asked during a pass is not sent twice.
    let running: Promise<void> = Promise.resolve();
    const log = options.log ?? console.error;
    // A pass that fails is logged, so the next one still runs.
    const pass = () => {
      running = running
        .then(() => QuestionRelay.pass(service, options))
        .catch((error: unknown) => {
          const reason =
            error instanceof Error ? error.message.slice(0, 120) : "unknown";
          log(`questions: Commander was not told (${reason})`);
        });
      return running;
    };
    let timer: ReturnType<typeof setInterval> | undefined;
    return {
      ...service,
      ask(...args) {
        const change = service.ask(...args);
        if (!("refusal" in change)) void pass();
        return change;
      },
      async deliver() {
        await pass();
        await service.deliver();
      },
      start(seconds) {
        service.start(seconds);
        timer ??= setInterval(() => void pass(), seconds * 1000);
      },
      stop() {
        service.stop();
        if (timer) clearInterval(timer);
        timer = undefined;
      },
    };
  }

  /** One pass: each open question not yet sent goes out once. Never throws. */
  static async pass(
    service: Pick<QuestionService, "get">,
    {
      database,
      messages,
      to,
      now = () => new Date(),
      log = console.error,
    }: QuestionRelayOptions,
  ): Promise<void> {
    const waiting = database
      .select({ id: agentQuestions.id })
      .from(agentQuestions)
      .where(
        sql`${agentQuestions.state} = 'open' and ${agentQuestions.id} not in (select ${questionRelays.questionId} from ${questionRelays})`,
      )
      .orderBy(asc(agentQuestions.askedAt))
      .all();
    for (const { id } of waiting) {
      const question = service.get(id);
      if (question?.state !== "open") continue;
      try {
        await messages.send({
          to,
          clientId: question.clientId,
          text: QuestionRelayText.of(question),
        });
        const relayedAt = now()
          .toISOString()
          .replace(/\.\d{3}Z$/, "Z");
        database
          .insert(questionRelays)
          .values({ questionId: id, relayedAt })
          .onConflictDoNothing()
          .run();
      } catch (error) {
        const reason =
          error instanceof Error ? error.message.slice(0, 120) : "unknown";
        log(`question ${id}: Commander was not told (${reason})`);
      }
    }
  }

  /** Whether Commander was sent `questionId`. */
  static relayed(database: AtlasDatabase, questionId: string): boolean {
    return Boolean(
      database
        .select()
        .from(questionRelays)
        .where(eq(questionRelays.questionId, questionId))
        .get(),
    );
  }
}
