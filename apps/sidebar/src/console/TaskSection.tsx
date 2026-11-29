import { movesFor, TaskDetail } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import { PENDING_NOTE } from "../moves";
import { AgentLinks } from "./agent-links";
import { TaskMenu } from "./task-menu";
import type { ConsoleState } from "./useConsole";

/** What the open task draws from. */
export interface TaskSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The task open in Missions. */
  task: WorkItem;
}

/**
 * The task open in Missions: its details page, pull requests and Jira
 * status, its actions, Commander's latest word on it, and the agent that
 * claimed it, when Atlas knows that agent.
 */
export function TaskSection({ state, task }: TaskSectionProps) {
  const { missions, actions, commander } = state;
  const agent = AgentLinks.forClaim(state.agents.all, task.claimedBy);
  return (
    <TaskDetail
      task={task}
      systemName={state.systemName(task.customer)}
      details={missions.details}
      pulls={missions.pulls.doc}
      pullsCopy={missions.pulls.copy}
      pullsLoading={missions.pulls.loading}
      mondayPrefix={state.mondayPrefix}
      jiraStatuses={missions.jira}
      request={missions.requestLine}
      commanderBusy={commander.open(task.ref) ? PENDING_NOTE : null}
      moves={TaskMenu.fromDatabase(task) ? movesFor(missions.range) : []}
      now={state.now}
      onDone={(t) => void actions.act(t, "task_done")}
      onState={(t, next) =>
        // Done keeps the done tool, which every host and the phone inbox know.
        next === "done"
          ? actions.save(t, "task_done")
          : actions.save(t, "task_state", { state: next })
      }
      onAssess={(t, change) => actions.save(t, "task_assess", change)}
      onMove={(t, to) => void actions.act(t, "task_move", { to })}
      onStatus={(t) => void commander.send(t, "status")}
      onExecute={(t) => void commander.send(t, "execute")}
      onPlan={(t) => void commander.plan(t)}
      onCopyReference={(t) => void state.menu.copyReference(t)}
      {...(agent
        ? {
            agentName: agent.name,
            onOpenAgent: () => state.go.openAgentOfTask(agent.id),
          }
        : {})}
    />
  );
}
