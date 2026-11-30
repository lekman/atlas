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

  /** A fingerprint of the records, to tell a changed read from the same one again. */
  static fingerprint(records: TaskRecords): string {
    return String(
      Bun.hash(
        JSON.stringify([records.clients, records.workstreams, records.items]),
      ),
    );
  }
}

/** A failure's short name; see `ReadNotes.failureName`. */
export const failureName = (error: unknown): string =>
  ReadNotes.failureName(error);
