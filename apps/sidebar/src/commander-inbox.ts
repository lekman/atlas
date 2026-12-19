// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import type { CommanderRequest } from "@atlas/ui/sidebar";

import { CommanderFailures } from "./commander-failures";
import type { InboxConfig } from "./config";

type Held = Record<string, CommanderRequest>;

/** What sending a Commander request needs from the hook that keeps the records. */
export interface CommanderDeps {
  runtime: Runtime;
  inbox: InboxConfig | undefined;
  /** Replaces the records; with `store` false the change stays on this device. */
  update: (change: (held: Held) => Held, store?: boolean) => void;
  /** Merges a part into one record, if it is held. */
  patch: (id: string, part: Partial<CommanderRequest>, store?: boolean) => void;
  /** Shows why a request could not be sent at all; null hides it. */
  setError: (error: string | null) => void;
  /** The records as they are now, not as the last render saw them. */
  held: () => Held;
}

/** A record as it goes into the phone inbox, before it has a state or times. */
export type QueuedRecord = Omit<
  CommanderRequest,
  "state" | "requestedAt" | "updatedAt"
>;

/** The phone inbox: a D1 database the Mac mini reads, reached through the Cloudflare connector. */
export class CommanderInbox {
  /** The rows of a D1 query answer, in either of the connector's shapes. */
  static rows(result: unknown): Array<Record<string, unknown>> {
    const first = Array.isArray(result)
      ? result[0]
      : Array.isArray((result as { result?: unknown } | null)?.result)
        ? (result as { result: unknown[] }).result[0]
        : result;
    const rows = (first as { results?: unknown } | null)?.results;
    return Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
  }

  /** One query on the phone inbox's D1 database, through the Cloudflare connector. */
  static d1(deps: CommanderDeps, sql: string, params: unknown[]) {
    return deps.runtime.call(
      deps.inbox!.server,
      deps.inbox!.tool,
      { database_id: deps.inbox!.databaseId, sql, params },
      { cache: false },
    );
  }

  /** Leaves a request in the phone inbox for the Mac mini; its record says whether it went. */
  static async queue(
    deps: CommanderDeps,
    record: QueuedRecord,
    tool: string,
    args: Record<string, unknown>,
    queuedSummary: string,
  ): Promise<boolean> {
    const now = new Date().toISOString();
    deps.update(
      (held) => ({
        ...held,
        [record.id]: {
          ...held[record.id],
          ...record,
          state: "sending",
          via: "inbox",
          requestedAt: now,
          updatedAt: now,
        },
      }),
      false,
    );
    if (!deps.inbox) {
      deps.patch(record.id, {
        state: "failed",
        summary: CommanderFailures.NO_ROUTE,
      });
      return true;
    }
    try {
      await CommanderInbox.d1(
        deps,
        "INSERT INTO requests (id, tool, args, ref, action, title, requested_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7) ON CONFLICT(id) DO NOTHING",
        [
          record.id,
          tool,
          JSON.stringify(args),
          record.ref,
          record.action,
          String(record.title ?? "").slice(0, 300),
          now,
        ],
      );
      deps.patch(record.id, {
        state: "queued",
        summary: queuedSummary,
        updatedAt: now,
      });
    } catch (err) {
      deps.patch(record.id, {
        state: "failed",
        updatedAt: new Date().toISOString(),
        summary: CommanderFailures.queued(err),
      });
    }
    return true;
  }
}
