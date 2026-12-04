import type { Runtime } from "@atlas/runtime";
import type { AgentRecord } from "@atlas/ui/console";
import { useState } from "react";

import { FailureWords } from "./failure-words";

/** How the last message to an agent went, shown under that agent. */
export interface AgentResult {
  id: string;
  text: string;
  tone: "ok" | "bad";
}

/**
 * Messages and nudges to an agent, through the dashboard host to its
 * client. Only one is on its way at a time, and the result stays with the
 * agent it was for.
 */
export function useAgentMessages(runtime: Runtime) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<AgentResult | null>(null);
  const tell = (
    agent: AgentRecord,
    args: { text?: string; nudge?: boolean },
  ) => {
    if (!agent.clientId) {
      setResult({
        id: agent.id,
        tone: "bad",
        text: "This agent has no client to message through.",
      });
      return;
    }
    setResult(null);
    setPending(agent.id);
    runtime
      .call(
        "host:dashboard",
        "agent_message",
        { to: agent.name, clientId: agent.clientId, ...args },
        { cache: false },
      )
      .then(() =>
        setResult({
          id: agent.id,
          tone: "ok",
          text: args.nudge ? `Nudged ${agent.name}.` : `Sent to ${agent.name}.`,
        }),
      )
      .catch((err: { message?: string }) =>
        setResult({
          id: agent.id,
          tone: "bad",
          text: `Not sent: ${FailureWords.refused(err)}.`,
        }),
      )
      .finally(() => setPending(null));
  };
  return {
    /** The agent a message is on its way to. */
    pending,
    result,
    /** Forgets the last result, as when another agent is opened. */
    clearResult: () => setResult(null),
    tell,
  };
}
