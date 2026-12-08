import type { WaitingItem, WorkItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";

const DATABASE = "db:";

/**
 * Asks the operator can mark done themselves. An ask that is a task in the
 * task database, blocked and waiting on the operator, is done when its task
 * is completed, so Done completes the task today. It does not move it.
 */
export class AskDone {
  /** The task an ask completes: its own task in the task database, else null. */
  static task(item: WaitingItem): WorkItem | null {
    if (item.kind !== "task" || !item.ref?.startsWith(DATABASE)) return null;
    return {
      ref: item.ref,
      title: item.title ?? item.ask ?? "",
      customer: item.customer ?? "",
    };
  }

  /**
   * The ids of the tasks that wait on the operator, without the `db:`
   * prefix, as the day report names its tasks.
   */
  static taskIds(rows: readonly BeamRow[] | null): ReadonlySet<string> {
    return new Set(
      (rows ?? []).flatMap((r) => {
        const task = AskDone.task(r.item);
        return task?.ref ? [task.ref.slice(DATABASE.length)] : [];
      }),
    );
  }

  /** The ask whose task has this id, or null. */
  static find(
    rows: readonly BeamRow[] | null,
    taskId: string,
  ): WaitingItem | null {
    const ref = DATABASE + taskId;
    return (
      (rows ?? []).find((r) => r.item.kind === "task" && r.item.ref === ref)
        ?.item ?? null
    );
  }

  /**
   * What Radar's Day area needs for Done: the ids of the tasks that are
   * asks, the call that marks one done, and the task being completed now.
   */
  static radar(
    rows: readonly BeamRow[] | null,
    state: { done(item: WaitingItem): Promise<void>; pending: string | null },
  ): {
    asks: ReadonlySet<string>;
    onDoneTask(taskId: string): void;
    completing: string | null;
  } {
    return {
      asks: AskDone.taskIds(rows),
      onDoneTask: (taskId) => {
        const ask = AskDone.find(rows, taskId);
        if (ask) void state.done(ask);
      },
      completing: state.pending?.startsWith(DATABASE)
        ? state.pending.slice(DATABASE.length)
        : null,
    };
  }

  /**
   * The rows without the asks marked done here. The waiting list reads
   * again every few minutes, and until then it still lists them.
   */
  static open(
    rows: BeamRow[] | null,
    finished: ReadonlySet<string>,
  ): BeamRow[] | null {
    if (!rows || !finished.size) return rows;
    return rows.filter((r) => !(r.item.ref && finished.has(r.item.ref)));
  }
}
