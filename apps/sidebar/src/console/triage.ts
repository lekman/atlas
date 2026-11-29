import type { TriageButtonState, TriageRow } from "@atlas/ui/console";
import {
  OPEN_STATES,
  quadrantOf,
  type CommanderRequest,
  type WorkItem,
} from "@atlas/ui/sidebar";

/**
 * Triage's rules: which tasks wait for a grade, which of Commander's
 * suggestions the pane shows, and what the Triage button offers.
 */
export class Triage {
  /** The open database tasks that have no value and effort yet. Meetings are never graded. */
  static ungraded(items: readonly WorkItem[]): WorkItem[] {
    return items.filter(
      (t) =>
        t.ref?.startsWith("db:") &&
        !t.done &&
        !t.meeting &&
        quadrantOf(t) === "unsized",
    );
  }

  /**
   * Commander's suggestions for tasks that are still ungraded, once its
   * request is done and this device has not saved them already.
   */
  static rows(
    request: CommanderRequest | null,
    saved: string | null,
    ungraded: readonly WorkItem[],
  ): TriageRow[] {
    if (request?.state !== "done" || request.id === saved) return [];
    return (request.suggestions ?? []).flatMap((s) => {
      const task = ungraded.find((t) => t.ref === s.ref);
      return task
        ? [
            {
              task,
              value: s.value,
              effort: s.effort,
              ...(s.why ? { why: s.why } : {}),
            },
          ]
        : [];
    });
  }

  /** What the Triage button offers: wait for Commander, open its suggestions, ask for some, or nothing. */
  static state(
    request: CommanderRequest | null,
    rows: readonly TriageRow[],
    ungraded: readonly WorkItem[],
  ): TriageButtonState {
    if (request && OPEN_STATES.has(request.state)) return "pending";
    if (rows.length) return "ready";
    return ungraded.length ? "send" : "none";
  }
}
