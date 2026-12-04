import { AgentDetail, type AgentRecord } from "@atlas/ui/console";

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
 * The agent open in Agents: its tasks with their actions, its terminal's
 * conversation or the messages it sent Atlas, and a box to message or
 * nudge it. A question in its messages opens in Beam.
 */
export function AgentDetailSection({ state, agent }: AgentDetailSectionProps) {
  const { conversation, messages } = state.agent;
  return (
    <AgentDetail
      key={agent.id}
      agent={agent}
      systemName={state.systemName}
      taskFor={(ref) => AgentLinks.task(state.items, ref)}
      taskActions={state.menu.actionsFor}
      taskActionsFooter={state.menu.footerFor}
      mondayPrefix={state.mondayPrefix}
      onOpenTask={state.go.openTask}
      onMessage={(text) => messages.tell(agent, { text })}
      onNudge={() => messages.tell(agent, { nudge: true })}
      pending={messages.pending === agent.id}
      result={messages.result?.id === agent.id ? messages.result : null}
      feed={conversation.feed}
      feedNote={conversation.feedNote}
      showClosed={state.agent.showClosed}
      onShowClosed={state.agent.setShowClosed}
      thread={conversation.thread}
      threadNote={conversation.threadNote}
      onOpenQuestion={state.go.openQuestion}
      now={state.now}
    />
  );
}
