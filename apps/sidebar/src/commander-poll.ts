import {
  OPEN_STATES,
  pickUpdate,
  type CommanderRequest,
} from "@atlas/ui/sidebar";

import { type CommanderDeps, CommanderInbox } from "./commander-inbox";
import { Failure } from "./failure";

/**
 * Follows open Commander requests: the inbox for the ones it carries, the
 * local server for the rest.
 */
export class CommanderPoll {
  /** Whether a request is open and past sending, so there is news to ask for. */
  static asking(r: CommanderRequest): boolean {
    return OPEN_STATES.has(r.state) && r.state !== "sending";
  }

  /** The ids of the requests to ask about, as one key that changes when a request opens or settles. */
  static openIds(records: Readonly<Record<string, CommanderRequest>>): string {
    return Object.values(records)
      .filter(CommanderPoll.asking)
      .map((r) => r.id)
      .sort()
      .join(",");
  }

  /** Asks once about every open request, and takes the news. */
  static async tick(deps: CommanderDeps): Promise<void> {
    const open = Object.values(deps.held()).filter(CommanderPoll.asking);
    await CommanderPoll.fromInbox(
      deps,
      open.filter((r) => r.via === "inbox"),
    );
    await CommanderPoll.fromHost(
      deps,
      open.filter((r) => r.via !== "inbox"),
    );
  }

  /**
   * Asks once, as `tick` does, without waiting. A failure that escapes
   * `tick` is logged, and the next minute asks again.
   */
  static follow(deps: CommanderDeps): void {
    CommanderPoll.tick(deps).catch((error: unknown) =>
      console.warn(
        "commander: checking open requests failed",
        Failure.code(error),
      ),
    );
  }

  /** Reads the inbox's rows for these requests, and takes each one newer than the record. */
  static async fromInbox(
    deps: CommanderDeps,
    open: CommanderRequest[],
  ): Promise<void> {
    if (!open.length || !deps.inbox) return;
    try {
      const rows = CommanderInbox.rows(
        await CommanderInbox.d1(
          deps,
          "SELECT id, action, state, summary, worker, updated_at FROM requests WHERE id IN (SELECT value FROM json_each(?1))",
          [JSON.stringify(open.map((r) => r.id))],
        ),
      );
      for (const x of rows) {
        const held = deps.held()[String(x.id)];
        if (!held || String(x.updated_at ?? "") <= String(held.updatedAt ?? ""))
          continue;
        deps.patch(held.id, pickUpdate({ ...x, updatedAt: x.updated_at }));
      }
    } catch {
      // Offline, or the connector asleep: next minute.
    }
  }

  /** Asks the local server about requests since the oldest of these, and takes each change. */
  static async fromHost(
    deps: CommanderDeps,
    open: CommanderRequest[],
  ): Promise<void> {
    if (!open.length || !deps.runtime.present) return;
    const since = open.map((r) => r.requestedAt).sort()[0];
    try {
      const answer = (await deps.runtime.call(
        "host:dashboard",
        "commander_requests",
        { since },
        { cache: false },
      )) as { items?: Array<Record<string, unknown>> } | null;
      for (const x of answer?.items ?? []) {
        const held = deps.held()[String(x.id)];
        if (!held || String(x.updatedAt ?? "") < String(held.updatedAt ?? ""))
          continue;
        if (
          x.updatedAt === held.updatedAt &&
          x.state === held.state &&
          String(x.summary ?? "") === String(held.summary ?? "")
        )
          continue;
        deps.patch(held.id, pickUpdate(x));
      }
    } catch {
      // Another device, or Commander asleep: next minute.
    }
  }
}
