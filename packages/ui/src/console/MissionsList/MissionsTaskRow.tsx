import type { WorkItem } from "../../sidebar/worklist/model";
import { TaskRow } from "../TaskRow";
import { MissionsListRules } from "./missions-list";
import { type OrderPlace, SavedViews } from "./saved-views";
import type { MissionsListProps } from "./types";

/** One task of the Missions list, with what the saved filter adds to its row. */
export interface MissionsTaskRowProps
  extends Pick<MissionsListProps, "mondayPrefix" | "onSelect" | "onDoneAsk">,
    Required<
      Pick<
        MissionsListProps,
        | "saved"
        | "selectedKey"
        | "actionsFor"
        | "actionsFooterFor"
        | "completing"
      >
    > {
  task: WorkItem;
  /** Today's order, or null when the morning brief has not run. */
  order: readonly OrderPlace[] | null;
  /** The refs of the asks that wait on the reader. */
  asks: ReadonlySet<string | undefined>;
  /** The refs of the tasks an agent's question waits on. */
  answering?: readonly string[];
}

/**
 * A Missions task row. In today's order the task's place, standing and
 * reason sit under its title, and "Waiting for an answer" when an agent's
 * question waits on it; an ask that waits on the reader has Done beside
 * the menu, which completes its task today.
 */
export function MissionsTaskRow({
  task,
  saved,
  order,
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
  const place = saved === "order" ? SavedViews.place(order, task) : null;
  const note = [
    place ? SavedViews.note(place) : null,
    task.ref && answering.includes(task.ref) ? "Waiting for an answer" : null,
  ]
    .filter(Boolean)
    .join(" · ");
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
