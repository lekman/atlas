import type { Runtime } from "@atlas/runtime";
import type { AgentRecord } from "@atlas/ui/console";
import { useState } from "react";

import { ConsoleStorage } from "./console-storage";
import { useAgentConversation } from "./useAgentConversation";
import { useAgentMessages } from "./useAgentMessages";
import { useKeptFlag } from "./useKeptFlag";

/**
 * The Agents section's state: the agent open, its conversation and the
 * messages sent to it, and the list's filters. Showing closed messages and
 * hiding idle agents are kept on this device; the rest lasts the page.
 */
export function useAgentSelection(
  runtime: Runtime,
  agents: readonly AgentRecord[] | null,
) {
  const [selected, setSelected] = useState<string | null>(null);
  const [showOffline, setShowOffline] = useState(false);
  const [showClosed, setShowClosed] = useKeptFlag(ConsoleStorage.CLOSED);
  const [hideIdle, setHideIdle] = useKeptFlag(ConsoleStorage.HIDE_IDLE);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const row = agents?.find((a) => a.id === selected) ?? null;
  const conversation = useAgentConversation(runtime, row, selected);
  const messages = useAgentMessages(runtime);
  return {
    selected,
    setSelected,
    /** Opens an agent, forgetting the result of a message to the last one. */
    open: (id: string) => {
      messages.clearResult();
      setSelected(id);
    },
    /** The open agent's row, or null. */
    row,
    showOffline,
    setShowOffline,
    showClosed,
    setShowClosed,
    hideIdle,
    setHideIdle,
    folded,
    setFolded,
    conversation,
    messages,
  };
}
