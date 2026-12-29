// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * Turns what the GitHub reader read into Atlas events. Every new line is
 * recorded as a `signal` event, matched or not, and a line that matches a
 * backlog item also as an `external` event on each item. Keys de-duplicate,
 * so a line is recorded once. With a dispatcher, each new signal is handed
 * to it with the pull request's current state (see `dispatcher.ts`).
 */
import type { Dataset } from "@atlas/core";

import { parseEventLine, type RegistryItem } from "./github-contract";
import { eventText, itemsForEvent, referenceKey } from "./github-matching";
import { factsOf, finishedEvents, remember } from "./github-reader-memory";
import type { ReaderState } from "./github-reader-state";
import { keyKnown, reviewRequested } from "./github-reader-store";
import {
  fromAlertLine,
  fromEventLine,
  type Happening,
  signalOf,
} from "./github-signals";
import * as schema from "./schema";

/** The pull request as the latest registry shows it, if it is open. */
export function openPullRequest(
  state: ReaderState,
  repository: string,
  number: number,
): RegistryItem | undefined {
  const key = referenceKey(repository, number);
  return state.registry?.items.find(
    (item) =>
      item.kind === "pr" && referenceKey(item.repo, item.number) === key,
  );
}

/**
 * Records one happening as a signal, and as an `external` event on each
 * item it matches, then hands the signal to the dispatcher. Returns
 * whether it was new.
 */
export function handle(
  state: ReaderState,
  happening: Happening,
  dataset: Dataset,
): boolean {
  const { database, connection, dispatcher, counts } = state;
  if (keyKnown(database, happening.key)) return false;
  const items =
    happening.kind === "alert"
      ? []
      : itemsForEvent(
          dataset,
          {
            kind: happening.kind,
            repo: happening.repo,
            number: happening.number,
            client: happening.client,
          },
          factsOf(state.memory, state.registry),
        );
  const row = {
    key: happening.key,
    event: happening.event,
    kind: happening.kind,
    repository: happening.repo,
    number: happening.number,
    client: happening.client,
    at: happening.at,
    applied: items.length > 0,
  };
  const signal = signalOf(happening, items);
  // The key and the events it becomes are stored together, so a line is
  // never half applied.
  const afterCommit: Array<() => void> = [];
  database.transaction((transaction) => {
    transaction.insert(schema.githubEvents).values(row).run();
    for (const recordId of items)
      connection?.record(
        {
          type: "external",
          source: "github",
          recordId,
          text: eventText(happening),
        },
        afterCommit,
      );
    connection?.record(signal, afterCommit);
  });
  for (const notify of afterCommit) notify();
  counts.signals += 1;
  if (items.length) counts.applied += 1;
  else counts.unmatched += 1;
  if (finishedEvents.has(happening.event)) remember(state.memory, row);
  if (connection && dispatcher)
    dispatcher.handle(
      signal,
      {
        ...(happening.kind === "pr"
          ? {
              pullRequest: openPullRequest(
                state,
                happening.repo,
                happening.number,
              ),
            }
          : {}),
        reviewRequested:
          happening.kind === "pr" &&
          reviewRequested(database, happening.repo, happening.number),
      },
      connection,
    );
  return true;
}

/**
 * Handles one whole line. Returns the happening when it was new, so the
 * caller can tell whether a merge or a close changed what the reader knows.
 */
export function readLine(
  state: ReaderState,
  text: string,
  dataset: Dataset,
): Happening | undefined {
  if (!text.trim()) return undefined;
  const read = parseEventLine(text);
  if (read.kind === "refused") {
    state.counts.refused += 1;
    return undefined;
  }
  if (read.kind === "skipped") {
    state.counts.skipped += 1;
    return undefined;
  }
  const happening =
    read.kind === "alert" ? fromAlertLine(read.line) : fromEventLine(read.line);
  return handle(state, happening, dataset) ? happening : undefined;
}
