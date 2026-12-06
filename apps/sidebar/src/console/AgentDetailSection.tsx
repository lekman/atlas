import {
  AgentFacts,
  AgentMessageForm,
  AgentMessages,
  AgentPlan,
  AgentSession,
  AgentWorkspace,
  type AgentRecord,
  herdrLive,
  LiveMap,
  SessionState,
  ShortcutsPanel,
  SHOW_LIVE_RADIAL,
} from "@atlas/ui/console";

import { AgentLinks } from "./agent-links";
import { ChatQuestion } from "./chat-question";
import type { ConsoleState } from "./useConsole";

/** What the open agent draws from. */
export interface AgentDetailSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The agent open in Agents. */
  agent: AgentRecord;
}

/**
 * Terminal: the agent's session as a chat, or its plain screen, and a box
 * to write it; for an agent outside Herdr, a message through Commander's
 * relay.
 */
function Terminal({ state, agent }: AgentDetailSectionProps) {
  const { address, screen, chat, terminal, messages } = state.agent;
  if (!address)
    return (
      <>
        <p className="console-note">
          {agent.name} runs in no Herdr terminal, so there is no screen to show.
          A message reaches it through Commander.
        </p>
        <AgentMessageForm
          agentName={agent.name}
          onMessage={(text) => messages.tell(agent, { text })}
          onNudge={() => messages.tell(agent, { nudge: true })}
          pending={messages.pending === agent.id}
          result={messages.result?.id === agent.id ? messages.result : null}
        />
      </>
    );
  return (
    <AgentSession
      key={address}
      agentName={agent.name}
      address={address}
      screen={screen}
      chat={chat}
      source={state.agent.source}
      noTranscript={state.agent.noTranscript}
      folder={herdrLive(agent)[0]?.cwd ?? null}
      shown={state.agent.view === "terminal"}
      answering={ChatQuestion.answering(state.beam, address)}
      onSend={(text, files) => terminal.send(address, text, files)}
      pending={terminal.pending !== null}
      result={terminal.result?.address === address ? terminal.result : null}
      {...state.agent.sendBox}
    />
  );
}

/**
 * The metadata column: the agent's facts and context, then the messages
 * an agent outside Herdr sent Atlas, or, for one in Herdr, Shortcuts that
 * fill its send box. The Live radial shows when `SHOW_LIVE_RADIAL` is on.
 */
function Aside({ state, agent }: AgentDetailSectionProps) {
  const { conversation, address } = state.agent;
  return (
    <>
      <AgentFacts agent={agent} systemName={state.systemName} now={state.now} />
      {SHOW_LIVE_RADIAL ? <LiveMap agent={agent} now={state.now} /> : null}
      {address ? null : (
        <div className="console-agent-said">
          <AgentMessages
            items={conversation.feed}
            note={conversation.feedNote}
            showClosed={state.agent.showClosed}
            onShowClosed={state.agent.setShowClosed}
            onOpenQuestion={state.go.openQuestion}
            now={state.now}
          />
        </div>
      )}
      {address ? (
        <ShortcutsPanel
          shortcuts={state.shortcuts}
          commands={state.agent.sendBox.commands}
          onPick={state.agent.fill}
        />
      ) : null}
    </>
  );
}

/**
 * The agent open in Agents: Terminal (its session as a chat, or its
 * screen) or Plan (what it is doing, what it hands you, its tasks) in the
 * main column, and its metadata on the right. The header holds the
 * terminal's state and the Screen switch. A question in its messages
 * opens in Beam; a task opens in Missions.
 */
export function AgentDetailSection({ state, agent }: AgentDetailSectionProps) {
  return (
    <AgentWorkspace
      key={agent.id}
      name={agent.name}
      view={state.agent.view}
      onView={state.agent.setView}
      terminal={<Terminal state={state} agent={agent} />}
      status={
        state.agent.address ? (
          <SessionState
            address={state.agent.address}
            state={
              state.agent.source === "chat"
                ? state.agent.chat.state
                : state.agent.screen.state
            }
            source={state.agent.source}
            {...(state.agent.noTranscript
              ? {}
              : { onScreen: state.agent.setScreen })}
          />
        ) : null
      }
      plan={
        <AgentPlan
          agent={agent}
          taskFor={(ref) => AgentLinks.task(state.items, ref)}
          taskActions={state.menu.actionsFor}
          taskActionsFooter={state.menu.footerFor}
          mondayPrefix={state.mondayPrefix}
          onOpenTask={state.go.openTask}
        />
      }
      aside={<Aside state={state} agent={agent} />}
    />
  );
}
