import type { TriageButtonState, TriageRow } from "@atlas/ui/console";
import {
  type CommanderRequest,
  OPEN_STATES,
  quadrantOf,
  type WorkItem,
} from "@atlas/ui/sidebar";

/**
 * Triage's rules: which tasks wait for a grade, which of Commander's
 * suggestions the pane shows, and what the Triage button offers.
 */
export class Triage {
  /** How long a triage request may wait for Commander before it counts as failed. */
  static readonly TIMEOUT_MINUTES = 10;

  /** Whether an open request has waited longer than the time out. */
  static timedOut(request: CommanderRequest, now: Date): boolean {
    const asked = Date.parse(request.requestedAt);
    return (
      Number.isFinite(asked) &&
      now.getTime() - asked > Triage.TIMEOUT_MINUTES * 60_000
    );
  }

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

  /**
   * What the Triage button offers: wait for Commander, open its
   * suggestions, ask again after a request that failed or waited too
   * long, ask for some, or nothing.
   */
  static state(
    request: CommanderRequest | null,
    rows: readonly TriageRow[],
    ungraded: readonly WorkItem[],
    now: Date = new Date(),
  ): TriageButtonState {
    const open = request && OPEN_STATES.has(request.state);
    if (open && !Triage.timedOut(request, now)) return "pending";
    if (rows.length) return "ready";
    if (!ungraded.length) return "none";
    if (open) return "failed";
    return request?.state === "failed" ? "failed" : "send";
  }

  /** Why the last triage did not arrive, for the note above Missions, or null. */
  static failure(
    request: CommanderRequest | null,
    state: TriageButtonState,
  ): string | null {
    if (state !== "failed" || !request) return null;
    return request.state === "failed"
      ? `Triage failed: ${request.summary?.trim() || "Commander gave no reason"}. Press Triage to try again.`
      : `Commander did not answer the triage request in ${Triage.TIMEOUT_MINUTES} minutes. Press Triage to try again.`;
  }
}
