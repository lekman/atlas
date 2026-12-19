// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { formatAgo } from "../../sidebar/format";
import type { AgentRecord } from "../agent-state";
import { ConsoleMenu, type MenuItem } from "../ConsoleMenu";
import { agentNote, agentWord, herdrLive, herdrWaitLine } from "../herdr";
import { HerdrChip, OrchestratorBadge } from "../HerdrChip";

/** What one row of the agents list shows and does. */
export interface AgentRowProps {
  /** The agent on the row. */
  agent: AgentRecord;
  /** The name of the group it speaks for, when it is the group's orchestrator. */
  leads?: string | null;
  /** Whether its detail is open. */
  selected: boolean;
  /** Whether an action is on its way to it, so its menu waits. */
  busy: boolean;
  /** Opens the agent. */
  onSelect(): void;
  /** Opens the agent to message it. */
  onMessage(): void;
  /** Asks the agent for a status. */
  onNudge(): void;
  /** Opens its task, when one of its tasks is on the worklist. */
  openTask?: (() => void) | null;
  now: Date;
}

/** The row's menu: Message and Nudge through its client, and its task when it has one. */
const menuItems = (
  agent: AgentRecord,
  busy: boolean,
  {
    onMessage,
    onNudge,
    openTask,
  }: Pick<AgentRowProps, "onMessage" | "onNudge" | "openTask">,
): MenuItem[] => [
  { label: "Message", onSelect: onMessage, disabled: busy || !agent.clientId },
  { label: "Nudge", onSelect: onNudge, disabled: busy || !agent.clientId },
  ...(openTask ? [{ label: "Open its task", onSelect: openTask }] : []),
];

/**
 * One agent in the list: its name, its status, the Herdr terminals it runs
 * in or else its machine, its last tool call, and what it waits on or is
 * doing. The row opens the agent; its menu messages it, nudges it or opens
 * its task.
 */
export function AgentRow(props: AgentRowProps) {
  const { agent: a, leads = null, selected, busy, onSelect, now } = props;
  const status = agentWord(a);
  const last = a.session?.activity?.lastCallAt;
  const terminals = herdrLive(a);
  const waits = terminals
    .map(herdrWaitLine)
    .find((line): line is string => line !== null);
  const note = waits ?? agentNote(a);
  return (
    <li
      className="console-task console-agent"
      data-selected={selected || undefined}
      data-orchestrator={leads ? true : undefined}
    >
      <button
        type="button"
        className="console-task-open"
        aria-current={selected ? "true" : undefined}
        onClick={onSelect}
      >
        <span className="console-task-title">{a.name}</span>
        <span className="console-task-meta">
          {leads ? <OrchestratorBadge group={leads} /> : null}
          <span className="console-badge" data-tone={status.tone}>
            {status.word}
          </span>
          {terminals.length ? (
            terminals.map((t) => (
              <HerdrChip
                key={t.address}
                terminal={t}
                showStatus={terminals.length > 1}
              />
            ))
          ) : (
            <span className="console-task-fact">{a.host}</span>
          )}
          {last ? (
            <span className="console-task-fact">
              last call {formatAgo(new Date(last), now)}
            </span>
          ) : null}
        </span>
        {note ? (
          <span
            className="console-agent-note console-clip"
            data-waits={waits ? true : undefined}
            title={note}
          >
            {note}
          </span>
        ) : null}
      </button>
      <span className="console-task-side">
        <ConsoleMenu
          label="Actions"
          name={a.name}
          items={menuItems(a, busy, props)}
          buttonClassName="console-task-move"
          icon="more"
        />
      </span>
    </li>
  );
}
