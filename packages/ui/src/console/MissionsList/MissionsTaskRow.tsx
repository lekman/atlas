import type { WorkItem } from "../../sidebar/worklist/model";
import { TaskRow } from "../TaskRow";
import { MissionsListRules } from "./missions-list";
import type { MissionsListProps } from "./types";

/** One task of the Missions list, with what Missions adds to its row. */
export interface MissionsTaskRowProps
  extends Pick<MissionsListProps, "mondayPrefix" | "onSelect" | "onDoneAsk">,
    Required<
      Pick<
        MissionsListProps,
        "selectedKey" | "actionsFor" | "actionsFooterFor" | "completing"
      >
    > {
  task: WorkItem;
  /** The refs of the asks that wait on the reader. */
  asks: ReadonlySet<string | undefined>;
  /** The refs of the tasks an agent's question waits on. */
  answering?: readonly string[];
}

/**
 * A Missions task row. "Waiting for an answer" sits under its title when
 * an agent's question waits on it; a task that waits on the reader has
 * Done beside the menu, which completes it today.
 */
export function MissionsTaskRow({
  task,
  asks,
  answering = [],
  selectedKey,
  mondayPrefix,
  actionsFor,
  actionsFooterFor,
  onSelect,
  onDoneAsk,
  completing,
}: MissionsTaskRowProps) {
  const key = MissionsListRules.taskKey(task);
  const note =
    task.ref && answering.includes(task.ref) ? "Waiting for an answer" : null;
  return (
    <TaskRow
      task={task}
      selected={key === selectedKey}
      mondayPrefix={mondayPrefix}
      actions={actionsFor(task)}
      actionsFooter={actionsFooterFor(task)}
      onSelect={onSelect}
      {...(note ? { note } : {})}
      {...(onDoneAsk && asks.has(task.ref)
        ? { onDone: onDoneAsk, doneBusy: completing !== null }
        : {})}
    />
  );
}
