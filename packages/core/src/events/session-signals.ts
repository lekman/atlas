/**
 * Signals about Claude Code sessions: a usage limit, an agent idle with
 * open work, and a question a session asked the person.
 */
import { z } from "zod/v4";

import { SessionAddress } from "../agent-questions";
import { Identifier } from "../model";
import { UsageLimitKind } from "./sources";

/**
 * A Claude Code session that hit a subscription usage limit. Read from
 * the session's transcript by the server; it holds the limit's kind and
 * reset time only, never the message Claude Code showed. `text` is the
 * fixed note the agent shows.
 */
export const UsageLimitSignalEvent = z.object({
  type: z.literal("signal"),
  source: z.literal("claude"),
  /** One signal per session and limit. */
  key: z.string().min(1).max(512),
  kind: z.literal("usage-limit"),
  event: z.literal("limit_reached"),
  /** The agent the session belongs to. */
  agentId: Identifier,
  /** The configured account the session ran under, or null when none is configured. */
  account: Identifier.nullable(),
  limitKind: UsageLimitKind,
  /** When the limit resets, ISO 8601, or null when Claude Code gave no time. */
  resetsAt: z.iso.datetime().nullable(),
  client: Identifier.nullable(),
  /** The agent's id, so the agent's log shows the signal. */
  recordIds: z.array(Identifier),
  /** When the session hit the limit, ISO 8601. */
  at: z.iso.datetime(),
  text: z.string().min(1),
});
/** A session that hit a usage limit. */
export type UsageLimitSignalEvent = z.infer<typeof UsageLimitSignalEvent>;

/** How an agent's session stands when it holds open work and is not working. */
export const idleSessionStates = ["idle", "gone"] as const;
/** The schema of an idle agent's session state. */
export const IdleSessionState = z.enum(idleSessionStates);
/** An idle agent's session state. */
export type IdleSessionState = z.infer<typeof IdleSessionState>;

/**
 * An agent that holds an open task and whose session has been idle, or
 * gone, for longer than a threshold. The server finds it by joining the
 * task database's claims to the Claude Code sessions. `idle_with_work`
 * opens it; `cleared` closes it, with the same key, once the agent works
 * again or no longer holds open work. `text` is a fixed note built by the
 * server.
 */
export const IdleWithWorkSignalEvent = z.object({
  type: z.literal("signal"),
  source: z.literal("atlas"),
  /** One key per spell of idleness: the agent and when it began. */
  key: z.string().min(1).max(512),
  kind: z.literal("agent"),
  event: z.enum(["idle_with_work", "cleared"]),
  agentId: Identifier,
  /** `idle`: the session is live and idle. `gone`: no live session. */
  session: IdleSessionState,
  /** How long the session has been idle or gone, in whole minutes. */
  minutes: z.number().int().nonnegative(),
  /** The open tasks the agent holds, earliest claim first. */
  taskIds: z.array(Identifier),
  client: Identifier.nullable(),
  /** The agent and its tasks, so their logs show the signal. */
  recordIds: z.array(Identifier),
  at: z.iso.datetime(),
  text: z.string().min(1),
});
/** An agent idle with open work, or the end of that spell. */
export type IdleWithWorkSignalEvent = z.infer<typeof IdleWithWorkSignalEvent>;

/**
 * A Claude Code session asked the person a question. `text` is the
 * question's title; a card's title is written for outside use, and a card
 * carries no question text anywhere.
 */
export const QuestionSignalEvent = z.object({
  type: z.literal("signal"),
  source: z.literal("claude"),
  /** `claude:question:<question id>`. */
  key: z.string().min(1).max(512),
  kind: z.literal("question"),
  event: z.literal("asked"),
  questionId: Identifier,
  /** The asking session's address. */
  session: SessionAddress,
  cardOnly: z.boolean(),
  client: Identifier.nullable(),
  /** The task the question is about, when the session named one. */
  recordIds: z.array(Identifier),
  /** When the session asked, ISO 8601. */
  at: z.iso.datetime(),
  text: z.string().min(1),
});
/** A question a session asked the person. */
export type QuestionSignalEvent = z.infer<typeof QuestionSignalEvent>;
