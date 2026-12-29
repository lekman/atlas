/**
 * The GitHub reader's SQLite reads and writes: the events file cursor, the
 * keys already read, and the pull requests seen in a registry.
 */
import { and, desc, eq, lte, sql } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import type { RegistryItem } from "./github-contract";
import { referenceKey } from "./github-matching";
import { finishedEvents } from "./github-reader-memory";
import type { Cursor, ReaderState } from "./github-reader-state";
import * as schema from "./schema";

/** Moves the cursor, and stores it with the last key read, if any. */
export function saveCursor(
  state: ReaderState,
  next: Cursor,
  lastKey: string | undefined,
): void {
  state.cursor = next;
  state.database
    .insert(schema.githubCursor)
    .values({ id: 1, ...next, lastKey: lastKey ?? null })
    .onConflictDoUpdate({
      target: schema.githubCursor.id,
      set: {
        inode: next.inode,
        offset: next.offset,
        ...(lastKey ? { lastKey } : {}),
      },
    })
    .run();
}

/** Whether a line with this key was read already. */
export function keyKnown(database: AtlasDatabase, key: string): boolean {
  return (
    database
      .select({ key: schema.githubEvents.key })
      .from(schema.githubEvents)
      .where(eq(schema.githubEvents.key, key))
      .get() !== undefined
  );
}

/** Whether a `review_requested` line was read for this pull request. */
export function reviewRequested(
  database: AtlasDatabase,
  repository: string,
  number: number,
): boolean {
  return (
    database
      .select({ key: schema.githubEvents.key })
      .from(schema.githubEvents)
      .where(
        and(
          eq(schema.githubEvents.event, "review_requested"),
          eq(
            sql`lower(${schema.githubEvents.repository})`,
            repository.toLowerCase(),
          ),
          eq(schema.githubEvents.number, number),
        ),
      )
      .get() !== undefined
  );
}

/** Keeps the newest `keptKeys` keys. */
export function pruneKeys(database: AtlasDatabase, keptKeys: number): void {
  const boundary = database
    .select({ sequence: schema.githubEvents.sequence })
    .from(schema.githubEvents)
    .orderBy(desc(schema.githubEvents.sequence))
    .limit(1)
    .offset(keptKeys)
    .get();
  if (!boundary) return;
  database.transaction((transaction) => {
    // Keep the latest fact for each finished item, not its deduplication key.
    transaction.run(sql`
      INSERT OR REPLACE INTO github_finished (repository, number, event, client)
      SELECT lower(repository), number, event, client FROM github_events
      WHERE sequence <= ${boundary.sequence} AND event IN ${[...finishedEvents]}
      ORDER BY sequence
    `);
    transaction
      .delete(schema.githubEvents)
      .where(lte(schema.githubEvents.sequence, boundary.sequence))
      .run();
  });
}

/** When the newest event that matched a backlog item happened, or `null`. */
export function lastEventAt(database: AtlasDatabase): string | null {
  const row = database
    .select({ at: sql<string>`max(${schema.githubEvents.at})` })
    .from(schema.githubEvents)
    .where(eq(schema.githubEvents.applied, true))
    .get();
  return row?.at ?? null;
}

/**
 * Stores each changed pull request's closed issues and checks, in SQLite
 * and in the memory, and keeps the `keptKeys` most recently seen only.
 */
export function storePullRequests(
  state: ReaderState,
  changed: readonly RegistryItem[],
  seenAt: string,
): void {
  state.database.transaction((transaction) => {
    for (const item of changed) {
      const row = {
        repository: item.repo.toLowerCase(),
        number: item.number,
        closes: item.closes,
        ci: item.ci,
        seenAt,
      };
      transaction
        .insert(schema.githubPullRequests)
        .values(row)
        .onConflictDoUpdate({
          target: [
            schema.githubPullRequests.repository,
            schema.githubPullRequests.number,
          ],
          set: { closes: row.closes, ci: row.ci, seenAt },
        })
        .run();
      state.memory.pullRequests.set(referenceKey(item.repo, item.number), {
        closes: item.closes,
        ci: item.ci,
      });
    }
    // Keep the most recently seen pull requests only. Rows seen in the same
    // read share `seenAt`, so the repository and number break the tie.
    transaction.run(
      sql`DELETE FROM github_pull_requests WHERE (repository, number) NOT IN (SELECT repository, number FROM github_pull_requests ORDER BY seen_at DESC, repository, number LIMIT ${state.keptKeys})`,
    );
  });
}
