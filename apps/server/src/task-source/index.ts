/**
 * Tasks from the task database. The task database is the master copy of
 * clients, workstreams and tasks; Atlas's SQLite keeps agents, groups,
 * accounts, requirements, questions and decisions. This folder turns task
 * database rows into core records and merges them into the SQLite dataset,
 * one client at a time.
 *
 * A row that does not match the core model is skipped and counted, never
 * thrown, so one bad row cannot stop the server.
 */
export { Claimants, claimantOf, summariseUnknownClaims } from "./claimants";
export { MergeRecords, type DanglingCount } from "./merge-records";
export { mergeTasks, TaskMerge } from "./merge-tasks";
export { ClientScope, onlyClients } from "./only-clients";
export { ItemLogRows, mapItemLogRows } from "./rows/item-log-rows";
export { mapTaskRows, TaskRowMapping } from "./rows/map-task-rows";
export { RowValues } from "./rows/row-values";
export type {
  ClientRow,
  HistoryRow,
  ItemLogRow,
  ItemRow,
  TaskRows,
  WorkstreamRow,
} from "./rows/types";
export {
  noUnknownClaimers,
  type MergedDataset,
  type TaskClaim,
  type TaskRecords,
  type TaskSource,
  type UnknownClaim,
  type UnknownClaimers,
} from "./types";
export { WorkingOn, type ClaimedWork } from "./working-on";
