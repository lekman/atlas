import type { TaskRecords, TaskSource } from "./types";

/** A task source narrowed to some of its clients. */
export class ClientScope {
  /**
   * A task source that keeps only some clients, with their workstreams,
   * items, claims and actions. For a view that shows one real client among
   * invented ones. The item log passes through: the task cache serves it
   * only for an item this source's last read kept.
   */
  static of(source: TaskSource, clientIds: readonly string[]): TaskSource {
    const wanted = new Set(clientIds);
    return {
      read: async () => ClientScope.records(await source.read(), wanted),
      ...(source.readItemLog
        ? { readItemLog: source.readItemLog.bind(source) }
        : {}),
    };
  }

  /** The records of the wanted clients, and the claims and actions on the items kept. */
  static records(
    records: TaskRecords,
    wanted: ReadonlySet<string>,
  ): TaskRecords {
    const items = records.items.filter((item) => wanted.has(item.clientId));
    const kept = new Set(items.map((item) => item.id));
    return {
      clients: records.clients.filter((client) => wanted.has(client.id)),
      workstreams: records.workstreams.filter((stream) =>
        wanted.has(stream.clientId),
      ),
      items,
      claims: records.claims.filter((claim) => kept.has(claim.itemId)),
      ...(records.acted
        ? { acted: records.acted.filter((action) => kept.has(action.itemId)) }
        : {}),
      skipped: records.skipped,
    };
  }
}

/** A task source that keeps only some clients; see `ClientScope.of`. */
export const onlyClients = (
  source: TaskSource,
  clientIds: readonly string[],
): TaskSource => ClientScope.of(source, clientIds);
