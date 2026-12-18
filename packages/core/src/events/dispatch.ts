/** What the dispatcher decided about a signal, for GitHub or for an agent. */
import { z } from "zod/v4";

import { Identifier } from "../model";
import {
  AgentDispatchOutcome,
  AgentDispatchRule,
  DispatchOutcome,
  GithubDispatchRule,
} from "./dispatch-rules";

const HttpsUrl = z.url({ protocol: /^https$/ });

/** What a GitHub rule decided about one signal, linked to it by `signalKey`. */
export const GithubDispatchEvent = z.object({
  type: z.literal("dispatch"),
  signalKey: z.string().min(1).max(512),
  rule: GithubDispatchRule,
  /** `dry` records the act without doing it. */
  mode: z.enum(["dry", "on"]),
  outcome: DispatchOutcome,
  repository: z.string().min(3).max(140),
  number: z.number().int().positive(),
  url: HttpsUrl,
  client: Identifier.nullable(),
  /** The decision also asks the reader to look. */
  needsYou: z.boolean(),
  /** The task a delegation created. */
  taskId: Identifier.optional(),
  /** Whether an agent was asked to start on the task. */
  woken: z.boolean().optional(),
  mergeMethod: z.enum(["squash", "merge", "rebase"]).optional(),
  text: z.string().min(1),
});
/** A GitHub rule's decision. */
export type GithubDispatchEvent = z.infer<typeof GithubDispatchEvent>;

/** What the nudge rule decided about an agent idle with open work. */
export const AgentDispatchEvent = z.object({
  type: z.literal("dispatch"),
  signalKey: z.string().min(1).max(512),
  rule: AgentDispatchRule,
  /** `dry` records the act without doing it. */
  mode: z.enum(["dry", "on"]),
  outcome: AgentDispatchOutcome,
  agentId: Identifier,
  /** The task the agent is asked to continue first, then the rest it holds. */
  taskIds: z.array(Identifier),
  client: Identifier.nullable(),
  /** The decision also asks the reader to look. */
  needsYou: z.boolean(),
  /** Whether the session was asked to continue. */
  woken: z.boolean().optional(),
  /** The command that restarts a gone session, for you to run. */
  command: z.string().min(1).max(200).optional(),
  text: z.string().min(1),
});
/** The nudge rule's decision. */
export type AgentDispatchEvent = z.infer<typeof AgentDispatchEvent>;

/** What the dispatcher decided, linked to its signal by `signalKey`. */
export const DispatchEvent = z.discriminatedUnion("rule", [
  GithubDispatchEvent,
  AgentDispatchEvent,
]);
/** Any dispatcher decision. */
export type DispatchEvent = z.infer<typeof DispatchEvent>;
