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
}

/**
 * A Missions task row. In today's order the task's place, standing and
 * reason sit under its title; an ask that waits on the reader has Done
 * beside the menu, which completes its task today.
 */
export function MissionsTaskRow({
  task,
  saved,
  order,
  asks,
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
  return (
    <TaskRow
      task={task}
      selected={key === selectedKey}
      mondayPrefix={mondayPrefix}
      actions={actionsFor(task)}
      actionsFooter={actionsFooterFor(task)}
      onSelect={onSelect}
      {...(place ? { note: SavedViews.note(place) } : {})}
      {...(onDoneAsk && asks.has(task.ref)
        ? { onDone: onDoneAsk, doneBusy: completing !== null }
        : {})}
    />
  );
}
