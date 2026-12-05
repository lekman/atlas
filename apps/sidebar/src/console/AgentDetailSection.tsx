import {
  AgentFacts,
  AgentMessageForm,
  AgentMessages,
  AgentPlan,
  AgentSession,
  AgentWorkspace,
  type AgentRecord,
  HerdrConversation,
  LiveMap,
  SessionState,
  SHOW_LIVE_RADIAL,
} from "@atlas/ui/console";

import { AgentLinks } from "./agent-links";
import type { ConsoleState } from "./useConsole";

/** What the open agent draws from. */
export interface AgentDetailSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The agent open in Agents. */
  agent: AgentRecord;
}

/**
 * Terminal: the agent's live screen and a box to write it, or, for an
 * agent outside Herdr, a message through Commander's relay.
 */
function Terminal({ state, agent }: AgentDetailSectionProps) {
  const { address, screen, terminal, messages } = state.agent;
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
      shown={state.agent.view === "terminal"}
      onSend={(text) => terminal.send(address, text)}
      pending={terminal.pending !== null}
      result={terminal.result?.address === address ? terminal.result : null}
    />
  );
}

/**
 * The metadata column: the agent's facts and context, then what it said:
 * its terminal's conversation, or the messages it sent Atlas. The Live
 * radial shows only when `SHOW_LIVE_RADIAL` turns it on.
 */
function Aside({ state, agent }: AgentDetailSectionProps) {
  const { conversation, address } = state.agent;
  return (
    <>
      <AgentFacts agent={agent} systemName={state.systemName} now={state.now} />
      {SHOW_LIVE_RADIAL ? <LiveMap agent={agent} now={state.now} /> : null}
      <div className="console-agent-said">
        {address ? (
          <HerdrConversation
            key={address}
            entries={conversation.thread}
            address={address}
            note={conversation.threadNote}
            now={state.now}
          />
        ) : (
          <AgentMessages
            items={conversation.feed}
            note={conversation.feedNote}
            showClosed={state.agent.showClosed}
            onShowClosed={state.agent.setShowClosed}
            onOpenQuestion={state.go.openQuestion}
            now={state.now}
          />
        )}
      </div>
    </>
  );
}

/**
 * The agent open in Agents: Terminal (its live screen) or Plan (what it
 * is doing, what it hands you, its tasks) in the main column, and its
 * metadata and conversation on the right. A question in its messages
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
            state={state.agent.screen.state}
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
