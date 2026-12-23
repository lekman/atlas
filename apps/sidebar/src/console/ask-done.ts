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

  /** The asks that are tasks, as tasks. */
  static tasks(rows: readonly BeamRow[] | null): WorkItem[] {
    return (rows ?? []).flatMap((r) => {
      const task = AskDone.task(r.item);
      return task ? [task] : [];
    });
  }

  /**
   * The refs of the tasks a question waits on. A question about a task
   * shows on the task's card, never as a row of its own.
   */
  static answering(rows: readonly BeamRow[] | null): string[] {
    return (rows ?? []).flatMap((r) =>
      r.item.kind !== "task" && r.item.ref ? [r.item.ref] : [],
    );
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
