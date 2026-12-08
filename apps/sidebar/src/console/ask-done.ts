import type {
  CommanderRequest,
  WaitingItem,
  WorkItem,
} from "@atlas/ui/sidebar";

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
   * Which asks marked done here stay hidden, from when each Done went out
   * (by task ref) and Commander's latest request for its ref. From the
   * phone, Done is queued for the Mac mini; a queue write that failed
   * shows the ask again, with the reason. A request older than the Done
   * says nothing about it.
   */
  static settled(
    sent: ReadonlyMap<string, string>,
    latest: (ref: string) => CommanderRequest | null,
  ): { hidden: ReadonlySet<string>; failure: string | null } {
    const hidden = new Set<string>();
    let failure: string | null = null;
    for (const [ref, at] of sent) {
      const request = latest(ref);
      const failed =
        request?.action === "done" &&
        request.state === "failed" &&
        request.requestedAt >= at;
      if (failed) failure = request.summary ?? "Done was not sent.";
      else hidden.add(ref);
    }
    return { hidden, failure };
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
