import type {
  BacklogItem,
  Client,
  Dataset,
  Decision,
  Question,
  Workstream,
} from "@atlas/core";

import type { TaskRecords } from "./types";

/** Counts the references and records the merge leaves out. */
export interface DanglingCount {
  dangling: number;
}

/**
 * The parts of the merge that do not touch agents: clients, workstreams
 * and items, and the questions and decisions that point at work.
 */
export class MergeRecords {
  /** SQLite's clients with the task source's laid over them; the home client in SQLite stays home. */
  static clients(base: Dataset, tasks: TaskRecords): Client[] {
    const homeId =
      base.clients.find((client) => client.home === true)?.id ??
      tasks.clients.find((client) => client.home === true)?.id;
    const withHome = (client: Client): Client => {
      const { home: _, ...rest } = client;
      return client.id === homeId ? { ...rest, home: true } : rest;
    };
    return [
      ...base.clients.map(
        (client) =>
          tasks.clients.find((candidate) => candidate.id === client.id) ??
          client,
      ),
      ...tasks.clients.filter(
        (client) => !base.clients.some((existing) => existing.id === client.id),
      ),
    ].map(withHome);
  }

  /**
   * Workstreams and items: SQLite's for the clients the source does not
   * cover, the source's for the rest. A task record that reuses an id
   * SQLite keeps, or names a client the source does not hold, is left out,
   * and a requirement or workstream an item can no longer name is removed.
   */
  static work(
    base: Dataset,
    tasks: TaskRecords,
    count: DanglingCount,
  ): { workstreams: Workstream[]; items: BacklogItem[] } {
    const fromSource = new Set(tasks.clients.map((client) => client.id));
    const keptWorkstreams = base.workstreams.filter(
      (workstream) => !fromSource.has(workstream.clientId),
    );
    const keptItems = base.items.filter(
      (item) => !fromSource.has(item.clientId),
    );
    const taken = new Set<string>(
      [
        ...base.clients,
        ...base.accounts,
        ...base.groups,
        ...base.agents,
        ...base.requirements,
        ...keptWorkstreams,
        ...keptItems,
        ...base.questions,
        ...base.decisions,
      ].map((record) => record.id),
    );
    const fits = (record: { id: string; clientId: string }) => {
      if (!fromSource.has(record.clientId) || taken.has(record.id)) {
        count.dangling++;
        return false;
      }
      taken.add(record.id);
      return true;
    };
    const workstreams = [...keptWorkstreams, ...tasks.workstreams.filter(fits)];
    const known = {
      requirements: new Set(base.requirements.map((each) => each.id)),
      workstreamClient: new Map(
        workstreams.map((each) => [each.id, each.clientId]),
      ),
    };
    const items = [...keptItems, ...tasks.items.filter(fits)].map((item) =>
      MergeRecords.repair(item, known, count),
    );
    return { workstreams, items };
  }

  /** An item without a requirement that is gone or a workstream of another client. */
  static repair(
    item: BacklogItem,
    known: {
      requirements: ReadonlySet<string>;
      workstreamClient: ReadonlyMap<string, string>;
    },
    count: DanglingCount,
  ): BacklogItem {
    let repaired = item;
    if (
      repaired.requirementId !== undefined &&
      !known.requirements.has(repaired.requirementId)
    ) {
      const { requirementId: _, ...rest } = repaired;
      repaired = rest;
      count.dangling++;
    }
    if (
      repaired.workstreamId !== undefined &&
      known.workstreamClient.get(repaired.workstreamId) !== repaired.clientId
    ) {
      const { workstreamId: _, ...rest } = repaired;
      repaired = rest;
      count.dangling++;
    }
    return repaired;
  }

  /**
   * Questions and decisions whose work still exists. A question must block
   * something, so one whose work is gone is left out; a decision loses
   * only what it decides.
   */
  static references(
    base: Dataset,
    workIds: ReadonlySet<string>,
    count: DanglingCount,
  ): { questions: Question[]; decisions: Decision[] } {
    const questions = base.questions.filter((question) => {
      if (workIds.has(question.blocks)) return true;
      count.dangling++;
      return false;
    });
    const decisions = base.decisions.map((decision) => {
      if (decision.decides === undefined || workIds.has(decision.decides))
        return decision;
      count.dangling++;
      const { decides: _, ...rest } = decision;
      return rest;
    });
    return { questions, decisions };
  }
}
