/** An agent question that moved on, as an event. */
import { z } from "zod/v4";

import { SessionAddress } from "../agent-questions";
import { Identifier } from "../model";

/** How far an agent question moved: answered, or delivered to the asking session. */
export const agentQuestionPhases = ["answered", "delivered"] as const;

/**
 * An agent question moved on: `answered` (answered, closed as answered in
 * the client's own tools, or withdrawn) or `delivered` (the asking session
 * has the answer). Its text never holds a card's content.
 */
export const AgentQuestionEvent = z.object({
  type: z.literal("agent-question"),
  questionId: Identifier,
  phase: z.enum(agentQuestionPhases),
  session: SessionAddress,
  client: Identifier.nullable(),
  /** The task the question is about, when the session named one. */
  recordIds: z.array(Identifier),
  text: z.string().min(1),
});
/** An agent question that moved on. */
export type AgentQuestionEvent = z.infer<typeof AgentQuestionEvent>;
