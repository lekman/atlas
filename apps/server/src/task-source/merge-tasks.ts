import { Dataset } from "@atlas/core";

import { Claimants } from "./claimants";
import { type DanglingCount, MergeRecords } from "./merge-records";
import type { MergedDataset, TaskRecords } from "./types";
import { WorkingOn } from "./working-on";

/**
 * Lays the task source's records over the SQLite dataset, one client at a
 * time, so the result reads as one consistent dataset.
 */
export class TaskMerge {
  /**
   * The SQLite dataset with the task source's clients laid over it. For every
   * client the task source holds, its client row, workstreams and items come
   * from the task source and replace what SQLite has for that client. Every
   * other client keeps its SQLite records, and agents, groups, accounts,
   * requirements, questions and decisions always come from SQLite.
   *
   * An agent's `workingOn` follows the task database. First come the items
   * it has claimed and not finished, earliest claim first. Then come the
   * open items it acted on through the task tools within the last
   * `RecentActions.windowMinutes` (a log entry, or a change of state or
   * fields), most recent first, so a session that never claims still shows
   * at the item it works on. A claim names an agent by id or name; an
   * action's author is matched as the session reader matches a session
   * name. Items of clients the task source does not cover keep their place
   * from SQLite, after both.
   *
   * The home client in SQLite stays home. A reference that breaks because
   * of the swap is removed and counted, so the result still reads as one
   * consistent dataset.
   */
  static merge(base: Dataset, tasks: TaskRecords): MergedDataset {
    const count: DanglingCount = { dangling: 0 };
    const fromSource = new Set(tasks.clients.map((client) => client.id));
    const clients = MergeRecords.clients(base, tasks);
    const { workstreams, items } = MergeRecords.work(base, tasks, count);
    const itemClient = new Map(items.map((item) => [item.id, item.clientId]));
    const { claimed, unknownClaims, ambiguousClaims } = WorkingOn.claims(
      base.agents,
      tasks.claims,
      itemClient,
      fromSource,
      count,
    );
    const fromTasks = WorkingOn.withActions(
      base.agents,
      claimed,
      tasks.acted ?? [],
      itemClient,
      fromSource,
    );
    const agents = WorkingOn.agents(
      base,
      fromTasks,
      itemClient,
      fromSource,
      count,
    );
    const workIds = new Set([
      ...base.requirements.map((requirement) => requirement.id),
      ...itemClient.keys(),
    ]);
    const { questions, decisions } = MergeRecords.references(
      base,
      workIds,
      count,
    );
    return {
      dataset: Dataset.parse({
        ...base,
        clients,
        agents,
        workstreams,
        items,
        questions,
        decisions,
      }),
      dangling: count.dangling,
      unknownClaimers: Claimants.summarise(unknownClaims),
      unknownClaims,
      ambiguousClaims,
    };
  }
}

/** The task source's records laid over SQLite; see `TaskMerge.merge`. */
export const mergeTasks = (base: Dataset, tasks: TaskRecords): MergedDataset =>
  TaskMerge.merge(base, tasks);
