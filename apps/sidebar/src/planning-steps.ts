// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { QUADRANTS, quadrantOf, type WorkItem } from "@atlas/ui/sidebar";

import { type Commander, requestId } from "./useCommander";

/** The words and the queued moves behind the sidebar's planning actions. */
export class PlanningSteps {
  /** What a refused or failed change says, by the runtime's error. */
  static failure(err: unknown, what: string, nothing: string): string {
    const { code, message } = (err ?? {}) as {
      code?: string;
      message?: string;
    };
    if (/right after you act/i.test(message ?? "")) {
      return `The Claude app didn't send it, because it only runs a change straight after a click in the page. ${nothing}: try again.`;
    }
    if (code === "cancelled") return `Declined in the Claude app. ${nothing}.`;
    if (code === "not_in_manifest" || code === "not_granted")
      return `${what} isn't switched on for this page yet.`;
    return `Couldn't confirm it (${message || code || "unknown error"}). The worklist refreshes on the next sync.`;
  }

  /** The short name of a task's quadrant: "Do", "Plan" and so on. */
  static quadrant(item: WorkItem): string {
    return QUADRANTS.find((q) => q.key === quadrantOf(item))!.short;
  }

  /** What a saved assessment says, by the quadrant before and after. */
  static assessed(before: string, after: string): string {
    return after === before
      ? `Saved. Still ${after}.`
      : `Saved. ${before} → ${after}.`;
  }

  /** What a refused assessment says: the claiming session, or the runtime's error. */
  static assessFailure(err: unknown): string {
    const message = (err as { message?: string }).message ?? "";
    const claim = /claimed by ([\w.-]+)/i.exec(message);
    return claim
      ? `The ${claim[1]} session has claimed this task, so the task database refuses changes from anyone else until it releases it. Nothing changed.`
      : PlanningSteps.failure(
          err,
          "Changing value, effort and due date",
          "Nothing changed",
        );
  }

  /** Leaves each move in the phone inbox for the Mac mini, and says so. */
  static async queueMoves(
    commander: Commander,
    items: readonly WorkItem[] | null,
    refs: readonly string[],
    to: string,
  ): Promise<string> {
    for (const ref of refs) {
      const id = requestId();
      const title = items?.find((t) => t.ref === ref)?.title ?? ref;
      await commander.queue(
        { id, ref, action: "move", title },
        "task_move",
        { id, ref, to },
        `Moving it to ${to}; the Mac mini applies it within a minute.`,
      );
    }
    return `Queued ${refs.length} moves to ${to}; the Mac mini applies them within a minute.`;
  }
}
