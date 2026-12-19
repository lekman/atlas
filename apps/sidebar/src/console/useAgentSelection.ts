// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import {
  type AgentRecord,
  type AgentView,
  AgentViews,
  herdrLive,
} from "@atlas/ui/console";
import { useEffect, useState } from "react";

import { ConsoleStorage } from "./console-storage";
import { useAgentConversation } from "./useAgentConversation";
import { useAgentMessages } from "./useAgentMessages";
import { useAgentTerminal } from "./useAgentTerminal";
import { useKeptFlag } from "./useKeptFlag";
import { useKeptText } from "./useKeptText";
import { useSlashCommands } from "./useSlashCommands";
import { useTerminalSend } from "./useTerminalSend";

/**
 * The Agents section's state: the agent open and its view, its live
 * terminal and the lines sent to it, the messages it sent Atlas and those
 * sent to it, and the list's filters. An agent opens on Terminal, as a
 * chat; the Screen switch shows the plain screen until another agent
 * opens. The terminal is read only while Agents is open on Terminal.
 * Its slash commands are read once, as its page opens in Agents, for the
 * slash menu and the Shortcuts panel; a shortcut puts a draft in the send
 * box. The agent open, showing closed messages and hiding idle agents are
 * kept on this device, so a reload opens the same agent; the rest lasts
 * the page. A kept agent that is no longer in the list opens nothing and
 * reads nothing. Its messages to Atlas are read only while Agents is open
 * and the agent is in the list.
 */
export function useAgentSelection(
  runtime: Runtime,
  agents: readonly AgentRecord[] | null,
  inAgents = true,
) {
  const [selected, setSelected] = useKeptText(ConsoleStorage.AGENT);
  const [view, setView] = useState<AgentView>(AgentViews.opening);
  const [showOffline, setShowOffline] = useState(false);
  const [showClosed, setShowClosed] = useKeptFlag(ConsoleStorage.CLOSED);
  const [hideIdle, setHideIdle] = useKeptFlag(ConsoleStorage.HIDE_IDLE);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [wantScreen, setWantScreen] = useState(false);
  const row = agents?.find((a) => a.id === selected) ?? null;
  const address = row ? (herdrLive(row)[0]?.address ?? null) : null;
  const conversation = useAgentConversation(
    runtime,
    row,
    inAgents && row ? row.id : null,
  );
  const messages = useAgentMessages(runtime);
  const reading = useAgentTerminal(
    runtime,
    address,
    inAgents && AgentViews.showsTerminal(view, address !== null),
    wantScreen,
  );
  const terminal = useTerminalSend(runtime, reading.refresh);
  const commands = useSlashCommands(runtime, address);
  const [draft, setDraft] = useState<{ text: string; key: number } | null>(
    null,
  );
  const { load } = commands;
  useEffect(() => {
    if (inAgents) load();
  }, [load, inAgents]);
  return {
    selected,
    /** Opens an agent, or closes it, keeping the view and the last results. */
    setSelected,
    /** Opens an agent on Terminal, forgetting the results of messages to the last one. */
    open: (id: string) => {
      messages.clearResult();
      terminal.clearResult();
      setView(AgentViews.opening());
      setWantScreen(false);
      setDraft(null);
      setSelected(id);
    },
    /** The open agent's row, or null. */
    row,
    view,
    setView,
    /** The terminal the open agent runs in, the one that matters most, or null. */
    address,
    /** What its Terminal view draws: the chat, or the plain screen. */
    source: reading.source,
    /** Whether its terminal has no Claude transcript, so the screen shows. */
    noTranscript: reading.noTranscript,
    /** Shows the plain screen, or the chat again. */
    setScreen: setWantScreen,
    /** Its screen, as last read. */
    screen: reading.screen,
    /** Its conversation, as last read. */
    chat: reading.chat,
    /** What its send box shows besides the message: the turn's clock, the slash commands, a shortcut's draft. */
    sendBox: {
      working: row ? herdrLive(row)[0]?.status === "working" : false,
      commands: commands.commands,
      commandsNote: commands.note,
      onCommands: commands.load,
      draft,
    },
    /** Puts text in the send box, as a shortcut does, and shows Terminal, where the box is. */
    fill: (text: string) => {
      setView("terminal");
      setDraft((d) => ({ text, key: (d?.key ?? 0) + 1 }));
    },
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
