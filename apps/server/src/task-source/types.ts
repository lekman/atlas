/**
 * The records a task source holds, and what laying them over the SQLite
 * dataset gives. Types and typed constants only; the rules that make and
 * use them are in files of their own.
 */
import type {
  BacklogItem,
  Client,
  Dataset,
  ItemLogEntry,
  Workstream,
} from "@atlas/core";

/** An agent's claim on an open item: the agent is working on it. */
export interface TaskClaim {
  itemId: string;
  /**
   * Who claimed it, as `claim_by` holds it: an Atlas agent id, or the
   * agent's name as other sessions address it. Matched without regard to case.
   */
  claimedBy: string;
  /** When it was claimed, ISO 8601, or absent when the row has no time. */
  claimedAt?: string;
}

/**
 * An open item an agent acted on recently through the task tools: a log
 * entry, or a change to the item's state or fields, written by that agent.
 */
export interface TaskAction {
  itemId: string;
  /**
   * Who acted, as the task database stores it: an Atlas agent id, or a
   * session name in the task database's form (lower case, words joined by
   * hyphens).
   */
  by: string;
  /** When this agent last acted on the item, ISO 8601. */
  at: string;
}

/** The records a task source holds, already checked against the core model. */
export interface TaskRecords {
  clients: Client[];
  workstreams: Workstream[];
  items: BacklogItem[];
  /** Claims on items that are not done, earliest first. */
  claims: TaskClaim[];
  /**
   * Open items agents acted on recently, most recent first, one entry for
   * each item and agent. Absent when the source does not read actions.
   */
  acted?: TaskAction[];
  /** Rows left out because they did not match the core model. */
  skipped: number;
}

/** Where tasks come from. The server reads it on every poll. */
export interface TaskSource {
  read(): Promise<TaskRecords>;
  /**
   * One item's log, newest first, at most `limit` entries. Read when a page
   * asks for it, never on a poll. Absent when the source keeps no log.
   */
  readItemLog?(itemId: string, limit: number): Promise<ItemLogEntry[]>;
}

/** The SQLite dataset with the task source laid over it, and what the merge left out. */
export interface MergedDataset {
  dataset: Dataset;
  /**
   * References left out of the served dataset because the record they
   * named no longer exists, and task records left out because their id or
   * client did not fit.
   */
  dangling: number;
  /** Claims that name no agent Atlas knows. No agent is ever made from one. */
  unknownClaimers: UnknownClaimers;
  /** The same claims one by one, with the client of the claimed item, for a scoped reader. */
  unknownClaims: UnknownClaim[];
  /** Claims that matched more than one agent. An id match wins; otherwise the claim is left out. */
  ambiguousClaims: number;
}

/** Claims whose claimer Atlas does not know: how many, and the distinct names they used. */
export interface UnknownClaimers {
  count: number;
  names: string[];
}

/** The summary when every claim names an agent Atlas knows. */
export const noUnknownClaimers: UnknownClaimers = { count: 0, names: [] };

/** One claim whose claimer Atlas does not know. */
export interface UnknownClaim {
  claimedBy: string;
  clientId: string;
}
