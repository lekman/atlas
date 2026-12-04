import { TriagePanel } from "@atlas/ui/console";

import { AgentDetailSection } from "./AgentDetailSection";
import { BeamDetailSection } from "./BeamDetailSection";
import { ShieldDetailSection } from "./ShieldDetailSection";
import { TaskSection } from "./TaskSection";
import type { ConsoleState } from "./useConsole";

/** What the detail pane draws from. */
export interface ConsoleDetailProps {
  /** The console's state, from `useConsole`; its `detail` says what to show. */
  state: ConsoleState;
}

/**
 * The detail pane beside the list: the triage pane, or the task, Shields
 * row, agent or ask open, as `state.detail` chose. The frame is given no
 * detail at all when the choice is none, so this draws nothing then.
 */
export function ConsoleDetail({ state }: ConsoleDetailProps) {
  const { triage, missions, shields, agent, beam } = state;
  switch (state.detail) {
    case "triage":
      return (
        <TriagePanel
          key={triage.request?.id}
          rows={triage.rows}
          systemName={state.systemName}
          onSave={triage.save}
          onCancel={() => triage.setOpen(false)}
          saving={triage.saving}
          failed={triage.failed}
        />
      );
    case "shield":
      return shields.selected ? (
        <ShieldDetailSection state={state} shield={shields.selected} />
      ) : null;
    case "agent":
      return agent.row ? (
        <AgentDetailSection state={state} agent={agent.row} />
      ) : null;
    case "ask":
      return beam.row ? (
        <BeamDetailSection state={state} row={beam.row} />
      ) : null;
    case "task":
      return missions.task ? (
        <TaskSection state={state} task={missions.task} />
      ) : null;
    default:
      return null;
  }
}
