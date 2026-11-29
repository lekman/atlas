import type { Runtime } from "@atlas/runtime";
import {
  herdrLive,
  readAgentFeed,
  readHerdrThread,
  type AgentRecord,
} from "@atlas/ui/console";

import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";

/** Both live reads repeat every 15 seconds, and are not stored. */
const watch = {
  refetchInterval: 15000,
  cache: { staleTime: 10000, gcTime: 600000 },
};

/**
 * What the selected agent said. An agent in a Herdr terminal shows its
 * conversation, read from the terminal it matters most in; any other shows
 * the messages it sent Atlas: its questions and reports, live only.
 */
export function useAgentConversation(
  runtime: Runtime,
  agent: AgentRecord | null,
  selected: string | null,
) {
  const address = agent ? (herdrLive(agent)[0]?.address ?? null) : null;
  const inHerdr = address !== null;
  const thread = useFeed(
    runtime,
    address
      ? {
          server: "host:dashboard",
          tool: "herdr_thread",
          args: { address, limit: 200 },
          accept: readHerdrThread,
          watch,
        }
      : null,
    "The dashboard host",
    address ?? "",
  );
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
    /** The terminal's conversation, null while it is read. */
    thread:
      thread.data?.address === address
        ? thread.data.entries
        : thread.failure
          ? []
          : null,
    threadNote: FailureWords.orUnreachable(
      thread,
      "The conversation comes from the dashboard server on your Mac, and this device can't reach it.",
    ),
  };
}
