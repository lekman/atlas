/**
 * A GitHub reader's state on a fresh database and an empty temporary
 * folder, with a connection that keeps what it records. Specs for the
 * parts of the reader share it.
 */
import type { AtlasEvent } from "@atlas/core";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { GithubReaderOptions } from "../../src/github-reader";
import { closeFile } from "../../src/github-reader-files";
import {
  createReaderState,
  type ReaderState,
} from "../../src/github-reader-state";
import { openDatabase, seedDataset, type RegistryItem } from "../../src";
import { matchingData, repository, sha } from "./github";

/** A reader state, what it recorded and logged, and a way to clean up. */
export interface ReaderHarness {
  state: ReaderState;
  recorded: AtlasEvent[];
  logged: string[];
  /** Writes a file into the reader's folder. */
  write(name: string, text: string): void;
  /** Closes the open events file and removes the temporary folder. */
  remove(): void;
}

/** A connected reader state on the matching dataset. */
export function readerHarness(
  options: Partial<GithubReaderOptions> = {},
): ReaderHarness {
  const directory = mkdtempSync(join(tmpdir(), "atlas-github-reader-"));
  const database = openDatabase(":memory:");
  seedDataset(database, matchingData);
  const recorded: AtlasEvent[] = [];
  const logged: string[] = [];
  const state = createReaderState({
    directory,
    database,
    log: (line) => logged.push(line),
    now: () => new Date("2026-10-24T10:00:30.000Z"),
    ...options,
  });
  state.connection = {
    dataset: () => matchingData,
    record: (event) => recorded.push(event),
  };
  return {
    state,
    recorded,
    logged,
    write: (name, text) => writeFileSync(join(state.directory, name), text),
    remove: () => {
      closeFile(state);
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

/** One `events.jsonl` line about pull request or issue `number`. */
export function eventLine(
  event: string,
  number: number,
  values: Record<string, unknown> = {},
): string {
  const kind = event.startsWith("issue_") ? "issue" : "pr";
  return `${JSON.stringify({
    v: 1,
    key: `${repository}#${number}:${event}:${kind === "pr" ? sha : "-"}`,
    event,
    kind,
    repo: repository,
    number,
    account: "example-login",
    client: "ashgrove",
    sha: kind === "pr" ? sha : null,
    at: "2026-10-24T10:00:00.000Z",
    ...values,
  })}\n`;
}

/** A `registry.json` text with the items and alerts given. */
export function registryText(
  items: RegistryItem[],
  values: Record<string, unknown> = {},
): string {
  return JSON.stringify({
    version: 1,
    generatedAt: "2026-10-24T10:00:00.000Z",
    intervalSeconds: 60,
    accounts: [
      {
        login: "example-login",
        ok: true,
        polledAt: "2026-10-24T10:00:00.000Z",
        error: null,
      },
    ],
    items,
    ...values,
  });
}
