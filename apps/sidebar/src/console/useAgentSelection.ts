import type { Runtime } from "@atlas/runtime";
import {
  type AgentRecord,
  type AgentView,
  AgentViews,
  herdrLive,
} from "@atlas/ui/console";
import { useState } from "react";

import { ConsoleStorage } from "./console-storage";
import { useAgentConversation } from "./useAgentConversation";
import { useAgentMessages } from "./useAgentMessages";
import { useAgentScreen } from "./useAgentScreen";
import { useKeptFlag } from "./useKeptFlag";
import { useTerminalSend } from "./useTerminalSend";

/**
 * The Agents section's state: the agent open and its view, its live
 * terminal and the lines sent to it, its conversation and the messages
 * sent to it, and the list's filters. An agent opens on Terminal. Its
 * screen is read only while Agents is open on Terminal. Showing closed
 * messages and hiding idle agents are kept on this device; the rest lasts
 * the page.
 */
export function useAgentSelection(
  runtime: Runtime,
  agents: readonly AgentRecord[] | null,
  inAgents = true,
) {
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<AgentView>(AgentViews.opening);
  const [showOffline, setShowOffline] = useState(false);
  const [showClosed, setShowClosed] = useKeptFlag(ConsoleStorage.CLOSED);
  const [hideIdle, setHideIdle] = useKeptFlag(ConsoleStorage.HIDE_IDLE);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const row = agents?.find((a) => a.id === selected) ?? null;
  const address = row ? (herdrLive(row)[0]?.address ?? null) : null;
  const conversation = useAgentConversation(runtime, row, selected);
  const messages = useAgentMessages(runtime);
  const screen = useAgentScreen(
    runtime,
    address,
    inAgents && AgentViews.showsTerminal(view, address !== null),
  );
  const terminal = useTerminalSend(runtime, screen.refresh);
  return {
    selected,
    /** Opens an agent, or closes it, keeping the view and the last results. */
    setSelected,
    /** Opens an agent on Terminal, forgetting the results of messages to the last one. */
    open: (id: string) => {
      messages.clearResult();
      terminal.clearResult();
      setView(AgentViews.opening());
      setSelected(id);
    },
    /** The open agent's row, or null. */
    row,
    view,
    setView,
    /** The terminal the open agent runs in, the one that matters most, or null. */
    address,
    /** Its screen, as last read. */
    screen: screen.screen,
    terminal,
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
