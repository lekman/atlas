import { useId, useState } from "react";

import { formatAgo } from "../../sidebar/format";
import type { WorkItem } from "../../sidebar/worklist/model";
import { ConsoleMenu, type MenuItem } from "../ConsoleMenu";
import { TaskRow } from "../TaskRow";
import { SectionHeading } from "../SectionHeading";
import { LiveMap } from "./LiveMap";
import { HerdrConversation } from "./Conversation";
import { AgentMessages } from "./Messages";
import {
  agentsBySystem,
  agentState,
  type AgentFeedItem,
  type AgentRecord,
} from "../agent-state";
import {
  agentNote,
  agentWord,
  herdrDoneAsks,
  herdrLive,
  herdrReason,
  herdrStatusWord,
  herdrWaitLine,
  isOrchestrator,
  type HerdrEntry,
  type HerdrTerminal,
} from "../herdr";

/** A group's agents with the one that speaks for it first. */
function orchestratorFirst(
  agents: readonly AgentRecord[],
  group: string,
): AgentRecord[] {
  return [
    ...agents.filter((a) => isOrchestrator(a, group)),
    ...agents.filter((a) => !isOrchestrator(a, group)),
  ];
}

export interface AgentsListProps {
  /** Every agent, or null before the host answered. */
  agents: readonly AgentRecord[] | null;
  notes?: readonly string[];
  systemName(client: string): string;
  scope: string | null;
  onScope?(): void;
  selectedId: string | null;
  onSelect(agent: AgentRecord): void;
  /** Whether offline agents show too. */
  showOffline: boolean;
  onShowOffline(show: boolean): void;
  /** Whether idle agents are hidden. */
  hideIdle?: boolean;
  onHideIdle?(hide: boolean): void;
  /** The systems in the order the page lists them. */
  clientOrder?: readonly string[];
  /** Systems whose group is folded. */
  folded?: ReadonlySet<string>;
  onFold?(folded: ReadonlySet<string>): void;
  onMessage(agent: AgentRecord): void;
  onNudge(agent: AgentRecord): void;
  /** Opens the agent's task, when one of its tasks is on the worklist. */
  openTask?(agent: AgentRecord): (() => void) | null;
  /** An action on its way to an agent: its id, so its menu waits. */
  pendingId?: string | null;
  now: Date;
}

const herdrTone = (t: HerdrTerminal) =>
  t.status === "blocked"
    ? "blocked"
    : t.status === "working"
      ? "moving"
      : "waiting";

/**
 * A Herdr terminal in one chip: the machine and the terminal's id, as
 * "Herdr server · t11". The agent's own badge carries Herdr's status, so a
 * chip repeats it only when the agent runs in more than one terminal.
 */
export function HerdrChip({
  terminal,
  showStatus = false,
}: {
  terminal: HerdrTerminal;
  /** Whether the chip names the terminal's own status too. */
  showStatus?: boolean;
}) {
  const word = herdrStatusWord(terminal);
  const machine = terminal.machine ?? terminal.address.split("/")[0];
  const id = terminal.terminal ?? terminal.address;
  return (
    <span
      className="console-badge console-herdr-chip"
      data-tone={showStatus ? herdrTone(terminal) : undefined}
      title={`Herdr terminal ${terminal.address}: ${word}`}
    >
      Herdr {machine} · {id}
      {showStatus ? ` · ${word}` : ""}
    </span>
  );
}

/**
 * Marks the agent that speaks for its group. Shown in the neutral tone,
 * since status hues are kept for status.
 */
function OrchestratorBadge({ group }: { group: string }) {
  return (
    <span
      className="console-badge console-orchestrator"
      title={`Orchestrator: speaks for ${group}`}
    >
      ◆ Orchestrator
    </span>
  );
}

/**
 * Agents: every agent by system, busiest first, each with the machine it
 * runs on, what it is doing and its latest activity, and a menu to message
 * it, nudge it or open its task. A system's heading folds its group; with a
 * system picked there are no headings. Offline agents are hidden until the
 * filter shows them, and the filter can hide idle ones too.
 */
export function AgentsList({
  agents,
  notes = [],
  systemName,
  scope,
  onScope,
  selectedId,
  onSelect,
  showOffline,
  onShowOffline,
  hideIdle = false,
  onHideIdle = () => {},
  clientOrder = [],
  folded = new Set(),
  onFold = () => {},
  onMessage,
  onNudge,
  openTask = () => null,
  pendingId = null,
  now,
}: AgentsListProps) {
  const inScope = (agents ?? []).filter((a) => !scope || a.customer === scope);
  const offline = inScope.filter((a) => agentState(a) === "offline").length;
  const idle = inScope.filter((a) => agentState(a) === "idle").length;
  const shown = inScope.filter((a) => {
    const state = agentState(a);
    return (
      (showOffline || state !== "offline") && (!hideIdle || state !== "idle")
    );
  });

  return (
    <div className="console-agents">
      <SectionHeading
        title="Agents"
        scope={scope ? systemName(scope) : null}
        {...(onScope ? { onScope } : {})}
      >
        <ConsoleMenu
          label="Filter"
          name="the agents"
          icon="filter"
          buttonClassName="console-chip console-icon-chip"
          items={[
            {
              label: `Show offline (${offline})`,
              checked: showOffline,
              onSelect: () => onShowOffline(!showOffline),
            },
            {
              label: `Hide idle (${idle})`,
              checked: hideIdle,
              onSelect: () => onHideIdle(!hideIdle),
            },
          ]}
        />
      </SectionHeading>
      {notes.map((n) => (
        <p key={n} className="console-request" role="status">
          {n}
        </p>
      ))}
      {agents === null ? (
        <p className="console-empty">Reading the agents…</p>
      ) : shown.length === 0 ? (
        <p className="console-empty">
          {!inScope.length
            ? "No agents to show."
            : hideIdle && idle > 0
              ? "No agent is active."
              : "No agent is online."}
        </p>
      ) : (
        agentsBySystem(shown, clientOrder).map((group) => {
          const isFolded = !scope && folded.has(group.system);
          return (
            <section
              key={group.system}
              className="console-group"
              aria-label={systemName(group.system)}
            >
              {scope ? null : (
                <h2 className="console-group-title">
                  <button
                    type="button"
                    className="console-group-toggle"
                    aria-expanded={!isFolded}
                    onClick={() => {
                      const next = new Set(folded);
                      if (isFolded) next.delete(group.system);
                      else next.add(group.system);
                      onFold(next);
                    }}
                  >
                    <span className="console-group-chevron" aria-hidden="true">
                      {isFolded ? "▸" : "▾"}
                    </span>
                    {systemName(group.system)}
                  </button>
                  <span className="console-group-count">
                    {group.agents.length}
                  </span>
                </h2>
              )}
              {isFolded ? null : (
                <ul className="console-tasks">
                  {orchestratorFirst(
                    group.agents,
                    systemName(group.system),
                  ).map((a) => {
                    const status = agentWord(a);
                    const leads = isOrchestrator(a, systemName(group.system));
                    const last = a.session?.activity?.lastCallAt;
                    const terminals = herdrLive(a);
                    const waits = terminals
                      .map(herdrWaitLine)
                      .find((line): line is string => line !== null);
                    const note = waits ?? agentNote(a);
                    const open = openTask(a);
                    const busy = pendingId === a.id;
                    const items: MenuItem[] = [
                      {
                        label: "Message",
                        onSelect: () => onMessage(a),
                        disabled: busy || !a.clientId,
                      },
                      {
                        label: "Nudge",
                        onSelect: () => onNudge(a),
                        disabled: busy || !a.clientId,
                      },
                      ...(open
                        ? [{ label: "Open its task", onSelect: open }]
                        : []),
                    ];
                    return (
                      <li
                        key={a.id}
                        className="console-task console-agent"
                        data-selected={a.id === selectedId || undefined}
                        data-orchestrator={leads || undefined}
                      >
                        <button
                          type="button"
                          className="console-task-open"
                          aria-current={
                            a.id === selectedId ? "true" : undefined
                          }
                          onClick={() => onSelect(a)}
                        >
                          <span className="console-task-title">{a.name}</span>
                          <span className="console-task-meta">
                            {leads ? (
                              <OrchestratorBadge
                                group={systemName(group.system)}
                              />
                            ) : null}
                            <span
                              className="console-badge"
                              data-tone={status.tone}
                            >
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
                              <span className="console-task-fact">
                                {a.host}
                              </span>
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
                            items={items}
                            buttonClassName="console-task-move"
                            icon="more"
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}

export interface AgentDetailProps {
  agent: AgentRecord;
  systemName(client: string): string;
  /** The agent's tasks on the worklist, by ref. */
  taskFor?(ref: string): WorkItem | null;
  onOpenTask?(ref: string): void;
  /** A task row's actions and the line under them, as in Missions. */
  taskActions?(task: WorkItem): readonly MenuItem[];
  taskActionsFooter?(task: WorkItem): string | undefined;
  /** The monday.com key prefix, to tell its keys from Jira's. */
  mondayPrefix?: string;
  onMessage(text: string): void;
  onNudge(): void;
  /** An action on its way: the buttons wait, nothing else changes. */
  pending?: boolean;
  /** What happened to the last action, in words. */
  result?: { text: string; tone: "ok" | "bad" } | null;
  /** What the agent told Atlas, newest first, or null before the host answered. */
  feed?: readonly AgentFeedItem[] | null;
  /** Why the feed is missing or old. */
  feedNote?: string | null;
  /** Whether answered and withdrawn questions show. */
  showClosed?: boolean;
  onShowClosed?(show: boolean): void;
  /** Opens one of its open questions in Beam. */
  onOpenQuestion?(id: string): void;
  /**
   * The conversation behind its first Herdr terminal, or null before the host
   * answered. With a terminal, it shows in place of the messages.
   */
  thread?: readonly HerdrEntry[] | null;
  /** Why the conversation is missing or old. */
  threadNote?: string | null;
  now: Date;
}

/**
 * One agent in full: its state, system, machine, what it is doing, how
 * long its session has run, its latest tool call and how many it has made,
 * the tasks it works on, its live view, and the messages it sent, such as
 * questions and done, error or waiting reports. A message box sends it a
 * message; Nudge asks it for a status; each runs through Commander's relay.
 */
export function AgentDetail({
  agent,
  systemName,
  taskFor = () => null,
  onOpenTask,
  taskActions = () => [],
  taskActionsFooter = () => undefined,
  mondayPrefix,
  onMessage,
  onNudge,
  pending = false,
  result = null,
  feed = null,
  feedNote = null,
  showClosed = false,
  onShowClosed = () => {},
  onOpenQuestion,
  thread = null,
  threadNote = null,
  now,
}: AgentDetailProps) {
  const name = useId();
  const [text, setText] = useState("");
  const activity = agent.session?.activity;
  const terminals = herdrLive(agent);
  const machines = [
    ...new Set(terminals.map((t) => t.machine).filter((m) => m !== null)),
  ];
  const facts: Array<[string, React.ReactNode]> = [
    ["Status", agentWord(agent).word],
    ["System", systemName(agent.customer)],
    ...(isOrchestrator(agent, systemName(agent.customer))
      ? ([
          ["Role", `Orchestrator, speaks for ${systemName(agent.customer)}`],
        ] as Array<[string, React.ReactNode]>)
      : []),
    ["Machine", machines.length ? machines.join(", ") : agent.host],
  ];
  if (agent.session?.since)
    facts.push(["Since", formatAgo(new Date(agent.session.since), now)]);
  if (activity?.startedAt)
    facts.push([
      "Session",
      `started ${formatAgo(new Date(activity.startedAt), now)}`,
    ]);
  if (activity?.lastCallAt)
    facts.push(["Last call", formatAgo(new Date(activity.lastCallAt), now)]);
  if (typeof activity?.toolCalls === "number")
    facts.push(["Tool calls", String(activity.toolCalls)]);

  return (
    <article
      className="console-detail console-agent-detail"
      aria-labelledby={`${name}-title`}
    >
      <header className="console-detail-head">
        <h2 id={`${name}-title`}>{agent.name}</h2>
      </header>
      <div className="console-detail-body console-agent-body">
        <div className="console-agent-column">
          <dl className="console-facts console-agent-facts">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {agentNote(agent) ? (
              <div className="console-agent-fact-wide">
                <dt>Doing</dt>
                <dd className="console-agent-doing">{agentNote(agent)}</dd>
              </div>
            ) : null}
          </dl>

          {terminals.length ? (
            <section className="console-detail-section" aria-label="Herdr">
              <h3 className="console-label">Herdr</h3>
              <ul className="console-herdr-list">
                {terminals.map((t) => (
                  <HerdrTerminalCard key={t.address} terminal={t} />
                ))}
              </ul>
            </section>
          ) : null}

          {agent.refs?.length ? (
            <section className="console-detail-section" aria-label="Working on">
              <h3 className="console-label">Working on</h3>
              <ul className="console-tasks">
                {agent.refs.map((ref) => {
                  const task = taskFor(ref);
                  if (!task)
                    return (
                      <li key={ref} className="console-note">
                        {ref}
                      </li>
                    );
                  const footer = taskActionsFooter(task);
                  return (
                    <TaskRow
                      key={ref}
                      task={task}
                      mondayPrefix={mondayPrefix}
                      actions={taskActions(task)}
                      {...(footer ? { actionsFooter: footer } : {})}
                      onSelect={() => onOpenTask?.(ref)}
                    />
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
        <div className="console-agent-column">
          <section className="console-detail-section" aria-label="Live">
            <h3 className="console-label">Live</h3>
            <LiveMap agent={agent} now={now} />
          </section>
          {terminals[0] ? (
            <HerdrConversation
              key={terminals[0].address}
              entries={thread}
              address={terminals[0].address}
              note={threadNote}
              now={now}
            />
          ) : (
            <AgentMessages
              items={feed}
              note={feedNote}
              showClosed={showClosed}
              onShowClosed={onShowClosed}
              {...(onOpenQuestion ? { onOpenQuestion } : {})}
              now={now}
            />
          )}
          <form
            className="console-detail-section console-agent-message"
            aria-label={`Message ${agent.name}`}
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim() || pending) return;
              onMessage(text.trim());
              setText("");
            }}
          >
            <h3 className="console-label">Message</h3>
            <label className="console-beam-note">
              <span className="console-visually-hidden">
                Your message to {agent.name}
              </span>
              <textarea
                rows={3}
                maxLength={4000}
                value={text}
                placeholder={`Write to ${agent.name}`}
                disabled={pending}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <div
              className="console-detail-actions console-beam-actions"
              role="group"
              aria-label="Agent actions"
            >
              <button
                type="submit"
                className="console-primary"
                aria-disabled={!text.trim() || pending || undefined}
              >
                Send
              </button>
              <button
                type="button"
                className="console-secondary"
                aria-disabled={pending || undefined}
                title="Ask it for a status"
                onClick={() => !pending && onNudge()}
              >
                Nudge
              </button>
            </div>
            {result ? (
              <p
                className="console-beam-status"
                data-tone={result.tone}
                role="status"
              >
                {result.text}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </article>
  );
}

/**
 * One Herdr terminal in an agent's detail: its chip, where it runs, and
 * what it waits on. A Question (blocked mid-turn) shows the question and
 * its choices as Herdr read them from the screen. A holding pattern (its
 * turn done, its last message handing the reader something) shows each
 * item to act on.
 */
function HerdrTerminalCard({ terminal }: { terminal: HerdrTerminal }) {
  const blocked = terminal.status === "blocked" ? terminal.blocked : undefined;
  const holding = herdrDoneAsks(terminal);
  const facts: Array<[string, string]> = [];
  if (terminal.where) facts.push(["Space", terminal.where]);
  if (terminal.cwd) facts.push(["Folder", terminal.cwd]);
  if (typeof terminal.turn === "number")
    facts.push(["Turns", String(terminal.turn)]);
  return (
    <li className="console-herdr-card">
      <HerdrChip terminal={terminal} showStatus />
      {facts.length ? (
        <dl className="console-facts console-herdr-facts">
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd className="console-clip" title={value}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {terminal.status === "blocked" ? (
        <div className="console-herdr-wait" role="note">
          <p className="console-herdr-reason">
            {herdrReason(blocked ?? { kind: null, message: null })}
          </p>
          {(blocked?.question ?? blocked?.message) ? (
            <p className="console-herdr-question">
              {blocked.question ?? blocked.message}
            </p>
          ) : null}
          {blocked?.options?.length ? (
            <ul className="console-herdr-options" aria-label="Choices">
              {blocked.options.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          ) : null}
          {blocked?.error ? (
            <p className="console-note">{blocked.error}</p>
          ) : null}
          <p className="console-note">
            Question: the agent paused mid-turn. Answer it in the prompt in{" "}
            {terminal.address}.
          </p>
        </div>
      ) : null}
      {holding ? (
        <div className="console-herdr-wait" role="note">
          <p className="console-herdr-reason">
            Holding pattern · {holding.title}
          </p>
          <ol className="console-herdr-asks" aria-label={holding.title}>
            {holding.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <p className="console-note">
            Holding pattern: its turn is over and it circles until you clear it.
            Reply with a new message to {terminal.address}.
          </p>
        </div>
      ) : null}
    </li>
  );
}
