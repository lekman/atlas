import type { TaskRecords } from "../task-source";

/** What the cache says about a read: whether it changed, and why one failed. */
export class ReadNotes {
  /** A short, secret-free name for a failure: its code or its class. */
  static failureName(error: unknown): string {
    if (error && typeof error === "object") {
      const code = (error as { code?: unknown }).code;
      if (typeof code === "string" && /^[\w.-]{1,64}$/.test(code)) return code;
      const name = (error as { name?: unknown }).name;
      if (typeof name === "string" && /^[\w.-]{1,64}$/.test(name)) return name;
    }
    return "unknown error";
  }

  /**
   * A fingerprint of the records, to tell a changed read from the same one
   * again. Claims and actions count by item and agent, in order, and not by
   * time: a second log entry on the same item changes nothing a page shows,
   * and one on another item moves that agent's ship.
   */
  static fingerprint(records: TaskRecords): string {
    return String(
      Bun.hash(
        JSON.stringify([
          records.clients,
          records.workstreams,
          records.items,
          records.claims.map((claim) => [claim.itemId, claim.claimedBy]),
          (records.acted ?? []).map((action) => [action.itemId, action.by]),
        ]),
      ),
    );
  }
}

/** A failure's short name; see `ReadNotes.failureName`. */
export const failureName = (error: unknown): string =>
  ReadNotes.failureName(error);
