/**
 * The dataset the API reads and serves: SQLite with the task database's
 * records laid over it, then GitHub state, fake tracking, idle notes and
 * agent activity for the views.
 */
import type { Dataset } from "@atlas/core";

import type { AgentActivity } from "./agent-activity";
import type { AtlasDatabase } from "./database";
import { withFakeDevelopment } from "./fake-development";
import type { GithubReader } from "./github-reader";
import type { IdleWatcher } from "./idle-with-work";
import { readDataset, type Overlay } from "./store";
import type { TaskCache } from "./task-cache";
import { mergeTasks, type MergedDataset } from "./task-source";

/** The task database's records laid over SQLite, once there has been a good read. */
export function taskOverlay(tasks?: TaskCache): Overlay | undefined {
  if (!tasks) return undefined;
  return (dataset) => {
    const current = tasks.current();
    return current ? mergeTasks(dataset, current).dataset : dataset;
  };
}

/** The merge as of now, for its counts, or `undefined` before a good read. */
export function mergedNow(
  database: AtlasDatabase,
  tasks?: TaskCache,
): MergedDataset | undefined {
  const current = tasks?.current();
  return current ? mergeTasks(readDataset(database), current) : undefined;
}

/** What views see laid over the dataset. Each layer is optional but activity. */
export interface ServedLayers {
  github?: GithubReader;
  fakeDevelopment: boolean;
  idle?: IdleWatcher;
  activity: AgentActivity;
}

/**
 * The dataset views read: real GitHub state first, then any fake
 * tracking, then the notes of agents idle with open work.
 */
export function servedDataset(
  dataset: Dataset,
  { github, fakeDevelopment, idle, activity }: ServedLayers,
): Dataset {
  const real = github ? github.overlay(dataset) : dataset;
  const tracked = fakeDevelopment ? withFakeDevelopment(real) : real;
  return activity.overlay(idle ? idle.overlay(tracked) : tracked);
}
