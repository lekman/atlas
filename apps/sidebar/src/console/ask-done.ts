import type { RadarAsk } from "@atlas/ui/console";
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

  /** The asks that are tasks, as Radar lists them: id, title, client and since. */
  static waiting(rows: readonly BeamRow[] | null): RadarAsk[] {
    return (rows ?? []).flatMap((r) => {
      const task = AskDone.task(r.item);
      if (!task?.ref) return [];
      return [
        {
          id: task.ref.slice(DATABASE.length),
          title: task.title,
          client: r.client ?? task.customer,
          ...(r.item.since ? { since: r.item.since } : {}),
        },
      ];
    });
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
   * asks, the asks to list, the call that marks one done, and the task
   * being completed now, and how to name an ask's client by its page key.
   * Only the asks of clients in Radar's scope count.
   */
  static radar(
    all: readonly BeamRow[] | null,
    state: { done(item: WaitingItem): Promise<void>; pending: string | null },
    inScope: (client: string) => boolean = () => true,
    clientName: (client: string) => string = (client) => client,
  ): {
    asks: ReadonlySet<string>;
    waiting: RadarAsk[];
    askClientName(client: string): string;
    onDoneTask(taskId: string): void;
    completing: string | null;
  } {
    // An ask with no client counts only when Radar is not narrowed to one, where inScope("") is true.
    const rows = (all ?? []).filter((r) => inScope(r.client ?? ""));
    return {
      asks: AskDone.taskIds(rows),
      waiting: AskDone.waiting(rows),
      askClientName: clientName,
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
   * (by task ref) and Commander's requests. From the phone, Done is queued
   * for the Mac mini; a Done request for the ref that failed after the
   * press shows the ask again, with the reason. Requests of other kinds,
   * and requests older than the press, say nothing about it.
   */
  static settled(
    sent: ReadonlyMap<string, string>,
    requests: Iterable<CommanderRequest>,
  ): { hidden: ReadonlySet<string>; failure: string | null } {
    const failed = new Map<string, CommanderRequest>();
    for (const r of requests) {
      const at = sent.get(r.ref);
      if (
        at &&
        r.action === "done" &&
        r.state === "failed" &&
        r.requestedAt >= at
      )
        failed.set(r.ref, r);
    }
    const hidden = new Set([...sent.keys()].filter((ref) => !failed.has(ref)));
    const last = [...failed.values()].at(-1);
    return {
      hidden,
      failure: last ? (last.summary ?? "Done was not sent.") : null,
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
