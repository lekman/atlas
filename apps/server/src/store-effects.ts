/** What each kind of event changes in the records, and why one is refused. */
import {
  type AtlasEvent,
  type Dataset,
  type Decision,
  idTaken,
  planLaunch,
} from "@atlas/core";
import { eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";
import { type Overlay, readDataset } from "./store-read";

/** Why an event was refused. The API turns it into a 404 or a 409. */
export class EventRejected extends Error {
  constructor(
    message: string,
    readonly reason: "missing" | "conflict",
  ) {
    super(message);
  }
}

type Transaction = Parameters<Parameters<AtlasDatabase["transaction"]>[0]>[0];
type EventOf<Type extends AtlasEvent["type"]> = Extract<
  AtlasEvent,
  { type: Type }
>;

/** The dataset as the open transaction sees it. */
function baseOf(transaction: Transaction): Dataset {
  return readDataset(transaction as unknown as AtlasDatabase);
}

function changeStatus(
  transaction: Transaction,
  event: EventOf<"status-change">,
) {
  const updated = transaction
    .update(schema.agents)
    .set({ status: event.to, note: event.text })
    .where(eq(schema.agents.id, event.agentId))
    .returning({ id: schema.agents.id })
    .all();
  if (updated.length === 0)
    throw new EventRejected(`no agent ${event.agentId}`, "missing");
}

function answerQuestion(
  transaction: Transaction,
  event: EventOf<"question-answered">,
  overlay: Overlay | undefined,
) {
  const question = transaction
    .select()
    .from(schema.questions)
    .where(eq(schema.questions.id, event.questionId))
    .get();
  if (!question)
    throw new EventRejected(`no question ${event.questionId}`, "missing");
  if (question.state === "answered")
    throw new EventRejected(
      `question ${event.questionId} is already answered`,
      "conflict",
    );
  const base = baseOf(transaction);
  const id = event.decision.id;
  if (idTaken(base, id) || (overlay && idTaken(overlay(base), id)))
    throw new EventRejected(
      `decision ${event.decision.id} already exists`,
      "conflict",
    );
  transaction
    .update(schema.questions)
    .set({ state: "answered", answer: event.answer })
    .where(eq(schema.questions.id, question.id))
    .run();
  const decision: Decision = { ...event.decision, fromQuestion: question.id };
  transaction.insert(schema.decisions).values(decision).run();
}

function launchAgent(
  transaction: Transaction,
  event: EventOf<"agent-launched">,
  overlay: Overlay | undefined,
) {
  const base = baseOf(transaction);
  if (overlay && idTaken(base, event.agentId))
    throw new EventRejected(`${event.agentId} already exists`, "conflict");
  const launch = planLaunch(overlay ? overlay(base) : base, event);
  if ("refusal" in launch)
    throw new EventRejected(launch.refusal.message, launch.refusal.reason);
  transaction.insert(schema.agents).values(launch.vessel).run();
}

function returnAgent(
  transaction: Transaction,
  event: EventOf<"agent-returned">,
) {
  const vessel = transaction
    .select({ parentId: schema.agents.parentId })
    .from(schema.agents)
    .where(eq(schema.agents.id, event.agentId))
    .get();
  if (!vessel) throw new EventRejected(`no agent ${event.agentId}`, "missing");
  if (vessel.parentId === null)
    throw new EventRejected(
      `${event.agentId} is not a launched vessel`,
      "conflict",
    );
  transaction
    .delete(schema.agents)
    .where(eq(schema.agents.id, event.agentId))
    .run();
}

/** Writes what an event changes. Some events only enter the log. */
export function applyEffect(
  transaction: Transaction,
  event: AtlasEvent,
  overlay: Overlay | undefined,
) {
  switch (event.type) {
    case "status-change":
      return changeStatus(transaction, event);
    case "question-answered":
      return answerQuestion(transaction, event, overlay);
    case "agent-launched":
      return launchAgent(transaction, event, overlay);
    case "agent-returned":
      return returnAgent(transaction, event);
    default:
    // Recorded and drawn; nothing stored changes. An agent question's
    // own row is written by `agent-questions.ts`.
  }
}
