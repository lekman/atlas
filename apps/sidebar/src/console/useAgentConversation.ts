import type { Runtime } from "@atlas/runtime";
import { herdrLive, readAgentFeed, type AgentRecord } from "@atlas/ui/console";

import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";

/** The read repeats every 15 seconds, and is not stored. */
const watch = {
  refetchInterval: 15000,
  cache: { staleTime: 10000, gcTime: 600000 },
};

/**
 * What the selected agent said outside a terminal: the messages it sent
 * Atlas, its questions and reports, live only. An agent in a Herdr
 * terminal reads nothing here, because its Terminal view shows the whole
 * conversation as a chat.
 */
export function useAgentConversation(
  runtime: Runtime,
  agent: AgentRecord | null,
  selected: string | null,
) {
  const inHerdr = agent ? herdrLive(agent).length > 0 : false;
  const messages = useFeed(
    runtime,
    selected && !inHerdr
      ? {
          server: "host:dashboard",
          tool: "agent_feed",
          args: { agentId: selected },
          accept: readAgentFeed,
          watch,
        }
      : null,
    "The dashboard host",
    selected ?? "",
  );
  return {
    inHerdr,
    /** The agent's messages: none in Herdr, null while they are read. */
    feed: inHerdr
      ? []
      : agent && messages.data?.agentId === agent.id
        ? messages.data.items
        : messages.failure
          ? []
          : null,
    feedNote: FailureWords.orUnreachable(
      messages,
      "Messages come from the dashboard server on your Mac, and this device can't reach it.",
    ),
  };
}
