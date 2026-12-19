/**
 * `GET /api/health`: counts only. It is open without a token, so it never
 * names a client, a task or a claimer; the unknown claimers' names are in
 * the list_agents reply, which needs a token.
 */
import type { Dataset } from "@atlas/core";

import { BackupHealth } from "./backup-health";
import { type GithubReader, noGithubSource } from "./github-reader";
import type { HerdrWaitingReader } from "./herdr-waiting";
import { noSessionSource, type SessionReader } from "./session-source";
import { noTaskSource, type TaskCache } from "./task-cache";
import type { MergedDataset } from "./task-source";

/** What health reads from the server. */
export interface HealthSources {
  version: string;
  build?: string;
  fakeDevelopment: boolean;
  github?: GithubReader;
  sessions?: SessionReader;
  herdr?: HerdrWaitingReader;
  tasks?: TaskCache;
  /** The status file the backup job writes. */
  backupStatusFile?: string;
  /** The SQLite dataset with the task overlay, which the GitHub health reads. */
  read(): Dataset;
  /** The merge as of now, or `undefined` before a good read. */
  merged(): MergedDataset | undefined;
}

/** The task database's health with the merge's counts, or none without one. */
function taskHealth(
  tasks: TaskCache | undefined,
  merged: () => MergedDataset | undefined,
) {
  if (!tasks)
    return {
      ...noTaskSource,
      dangling: 0,
      ambiguousClaims: 0,
      unknownClaimers: 0,
    };
  const merge = merged();
  return {
    ...tasks.health(),
    dangling: merge?.dangling ?? 0,
    ambiguousClaims: merge?.ambiguousClaims ?? 0,
    unknownClaimers: merge?.unknownClaimers.count ?? 0,
  };
}

/** Whether the server is up, its version and build, and each source's counts. */
export function health(sources: HealthSources) {
  const { version, build, fakeDevelopment, github, sessions, herdr, tasks } =
    sources;
  return {
    status: "ok",
    version,
    ...(build ? { build } : {}),
    ...(fakeDevelopment ? { development: "fake" } : {}),
    github: github ? github.health(sources.read()) : noGithubSource,
    sessions: sessions ? sessions.health() : noSessionSource,
    herdr: herdr ? { enabled: true, ...herdr.health() } : { enabled: false },
    tasks: taskHealth(tasks, sources.merged),
    backup: BackupHealth.read(sources.backupStatusFile),
  };
}
