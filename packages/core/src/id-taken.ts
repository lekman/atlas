/** Whether an ID is in use by any record, client or account of a dataset. */
import type { Dataset } from "./model";
import { findRecord } from "./records";

/** Looks up whether an ID is in use. */
export class IdUse {
  /** Client and account IDs are reserved too, though neither is a map record. */
  static taken(dataset: Dataset, id: string): boolean {
    return (
      dataset.clients.some((client) => client.id === id) ||
      dataset.accounts.some((account) => account.id === id) ||
      findRecord(dataset, id) !== null
    );
  }
}

/** Whether an ID is in use by any record, client or account of a dataset. */
export const idTaken = IdUse.taken;
