import type { WorkItem } from "../../sidebar/worklist/model";
import type { AgentRecord } from "../agent-state";
import type { MenuItem } from "../ConsoleMenu";
import { agentNote, herdrLive } from "../herdr";
import { HerdrWait } from "../HerdrWait";
import { TaskRow } from "../TaskRow";

/** What an agent's plan shows and does. */
export interface AgentPlanProps {
  /** The agent open in Agents. */
  agent: AgentRecord;
  /** The agent's tasks on the worklist, by ref. */
  taskFor?(ref: string): WorkItem | null;
  /** Opens one of its tasks in Missions, by ref. */
  onOpenTask?(ref: string): void;
  /** A task row's actions, as in Missions. */
  taskActions?(task: WorkItem): readonly MenuItem[];
  /** The line under a task row's actions, as in Missions. */
  taskActionsFooter?(task: WorkItem): string | undefined;
  /** The monday.com key prefix, to tell its keys from Jira's. */
  mondayPrefix?: string;
}

/**
 * An agent's plan: what it says it is doing, what its terminals wait on the
 * reader for (a question, or a holding pattern's To do list), and the tasks
 * it works on, each with its actions as in Missions.
 */
export function AgentPlan({
  agent,
  taskFor = () => null,
  onOpenTask,
  taskActions = () => [],
  taskActionsFooter = () => undefined,
  mondayPrefix,
}: AgentPlanProps) {
  const doing = agentNote(agent);
  const refs = agent.refs ?? [];
  return (
    <div className="console-agent-plan">
      <section className="console-detail-section" aria-label="Doing">
        <h3 className="console-label">Doing</h3>
        <p className="console-agent-doing">
          {doing || "It has not said what it is doing."}
        </p>
      </section>
      {herdrLive(agent).map((t) => (
        <HerdrWait key={t.address} terminal={t} />
      ))}
      <section className="console-detail-section" aria-label="Working on">
        <h3 className="console-label">Working on</h3>
        {refs.length ? (
          <ul className="console-tasks">
            {refs.map((ref) => {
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
        ) : (
          <p className="console-note">No task on the worklist names it.</p>
        )}
      </section>
    </div>
  );
}
