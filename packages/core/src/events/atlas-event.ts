/**
 * What happens in Atlas. Every change to the picture comes from one of these,
 * so the same event drives the database write, the animation, the log line
 * and the sound.
 */
import { z } from "zod/v4";

import { AgentStatus, Decision, Identifier } from "../model";
import { AccountSwitchEvent } from "./account-switch";
import { AgentQuestionEvent } from "./agent-question-event";
import { DispatchEvent } from "./dispatch";
import { SignalEvent } from "./signal";
import { ExternalSource } from "./sources";

/** Any event, by its `type`. */
export const AtlasEvent = z.discriminatedUnion("type", [
  SignalEvent,
  DispatchEvent,
  AccountSwitchEvent,
  AgentQuestionEvent,
  z.object({
    type: z.literal("agent-message"),
    from: Identifier,
    to: Identifier,
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal("external"),
    source: ExternalSource,
    recordId: Identifier,
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal("status-change"),
    agentId: Identifier,
    to: AgentStatus,
    text: z.string().min(1),
    /** The agent's full account, such as what a finished piece of work did. */
    detail: z.string().min(1).max(4000).optional(),
  }),
  z.object({
    type: z.literal("question-answered"),
    questionId: Identifier,
    answer: z.string().min(1),
    decision: Decision,
  }),
  z.object({
    type: z.literal("agent-launched"),
    /** The new vessel's id. */
    agentId: Identifier,
    /** The agent it is launched from. */
    parentId: Identifier,
    name: z.string().min(1),
    /** Backlog item ids the vessel works. Absent means it stays by its parent. */
    workingOn: z.array(Identifier).optional(),
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal("agent-returned"),
    /** The vessel that has finished and goes back to its parent. */
    agentId: Identifier,
    text: z.string().min(1),
  }),
]);
/** Any event. */
export type AtlasEvent = z.infer<typeof AtlasEvent>;

/** A launch: a new vessel that leaves its parent. */
export type LaunchEvent = Extract<AtlasEvent, { type: "agent-launched" }>;
