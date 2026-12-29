/**
 * What the GitHub reader remembers about pull requests and issues that left
 * the registry, and about each pull request's checks. It is loaded from
 * SQLite when the reader is made, so a restart keeps it.
 */
import { inArray } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { CiState, Registry } from "./github-contract";
import {
  type FinishedItem,
  type GithubFacts,
  type PullRequestMemory,
  referenceKey,
} from "./github-matching";
import * as schema from "./schema";

/** The events after which a pull request or issue has left the registry. */
export const finishedEvents: ReadonlySet<string> = new Set<string>([
  "merged",
  "closed",
  "issue_closed",
]);

/** Merged and closed items and pull request state, by `referenceKey`. */
export interface ReaderMemory {
  merged: Map<string, FinishedItem>;
  closedPullRequests: Map<string, FinishedItem>;
  closedIssues: Map<string, FinishedItem>;
  pullRequests: Map<string, PullRequestMemory>;
}

/** One stored or new event, as far as the memory needs it. */
export interface FinishedRow {
  event: string;
  repository: string;
  number: number;
  client: string | null;
}

/** Keeps a merge or a close; any other event is ignored. */
export function remember(memory: ReaderMemory, row: FinishedRow): void {
  const finished = {
    repository: row.repository,
    number: row.number,
    client: row.client,
  };
  const key = referenceKey(row.repository, row.number);
  if (row.event === "merged") memory.merged.set(key, finished);
  if (row.event === "closed") memory.closedPullRequests.set(key, finished);
  if (row.event === "issue_closed") memory.closedIssues.set(key, finished);
}

/** The memory earlier runs left in SQLite. */
export function loadMemory(database: AtlasDatabase): ReaderMemory {
  const memory: ReaderMemory = {
    merged: new Map(),
    closedPullRequests: new Map(),
    closedIssues: new Map(),
    pullRequests: new Map(),
  };
  for (const row of database.select().from(schema.githubFinished).all())
    remember(memory, row);
  for (const row of database
    .select()
    .from(schema.githubEvents)
    .where(inArray(schema.githubEvents.event, [...finishedEvents]))
    .all())
    remember(memory, row);
  for (const row of database.select().from(schema.githubPullRequests).all())
    memory.pullRequests.set(referenceKey(row.repository, row.number), {
      closes: row.closes,
      ci: row.ci as CiState | null,
    });
  return memory;
}

/** The facts matching works from: the registry's items and the memory. */
export function factsOf(
  memory: ReaderMemory,
  registry: Registry | undefined,
): GithubFacts {
  return { registry: registry?.items ?? [], ...memory };
}
