import type { Agent, Dataset } from "@atlas/core";

import { Claimants } from "./claimants";
import type { DanglingCount } from "./merge-records";
import { TaskActors } from "./task-actors";
import type { TaskAction, TaskClaim, UnknownClaim } from "./types";

/** The claims, by agent, with the claims that named nobody. */
export interface ClaimedWork {
  /** Item ids by agent id, in claim order. */
  claimed: Map<string, string[]>;
  unknownClaims: UnknownClaim[];
  ambiguousClaims: number;
}

/** Which items each agent is working on, from the task source and SQLite. */
export class WorkingOn {
  /**
   * The claims, by agent, in claim order. A claim on an item the merge
   * left out is left out with it, and a claim that names no agent is
   * counted, never turned into one.
   */
  static claims(
    agents: readonly Agent[],
    claims: readonly TaskClaim[],
    itemClient: ReadonlyMap<string, string>,
    fromSource: ReadonlySet<string>,
    count: DanglingCount,
  ): ClaimedWork {
    let ambiguousClaims = 0;
    const unknownClaims: UnknownClaim[] = [];
    const claimed = new Map<string, string[]>();
    for (const claim of claims) {
      const { agentId, ambiguous } = Claimants.of(agents, claim.claimedBy);
      if (ambiguous) ambiguousClaims++;
      const clientId = itemClient.get(claim.itemId);
      if (agentId === undefined) {
        if (!ambiguous && clientId !== undefined)
          unknownClaims.push({ claimedBy: claim.claimedBy.trim(), clientId });
        continue;
      }
      if (clientId === undefined || !fromSource.has(clientId)) {
        count.dangling++;
        continue;
      }
      WorkingOn.add(claimed, agentId, claim.itemId);
    }
    return { claimed, unknownClaims, ambiguousClaims };
  }

  /**
   * Each agent's claimed items, then the items it acted on recently, most
   * recent first. An author is matched as the session reader matches a
   * session name (`TaskActors`). An action whose author names no agent, or
   * more than one, is passed over and not counted: a log entry is not a
   * claim. So is an action on an item the merge left out.
   */
  static withActions(
    agents: readonly Agent[],
    claimed: ReadonlyMap<string, readonly string[]>,
    acted: readonly TaskAction[],
    itemClient: ReadonlyMap<string, string>,
    fromSource: ReadonlySet<string>,
  ): Map<string, string[]> {
    const lists = new Map<string, string[]>();
    for (const [agentId, items] of claimed) lists.set(agentId, [...items]);
    for (const action of acted) {
      const clientId = itemClient.get(action.itemId);
      if (clientId === undefined || !fromSource.has(clientId)) continue;
      const { agentId } = TaskActors.agentOf(agents, action.by);
      if (agentId !== undefined) WorkingOn.add(lists, agentId, action.itemId);
    }
    return lists;
  }

  /** Adds an item to an agent's list once. */
  static add(lists: Map<string, string[]>, agentId: string, itemId: string) {
    const list = lists.get(agentId) ?? [];
    if (!list.includes(itemId)) list.push(itemId);
    lists.set(agentId, list);
  }

  /**
   * Every agent with its `workingOn` from the task source first, in the
   * order given, then SQLite's own entries for clients the source does not
   * cover. An entry whose item is gone is removed and counted. An agent
   * whose list did not change is returned as it was.
   */
  static agents(
    base: Dataset,
    fromTasks: ReadonlyMap<string, readonly string[]>,
    itemClient: ReadonlyMap<string, string>,
    fromSource: ReadonlySet<string>,
    count: DanglingCount,
  ): Agent[] {
    const baseClient = new Map(
      base.items.map((item) => [item.id, item.clientId]),
    );
    return base.agents.map((agent) => {
      // SQLite's own entries count only for clients the source does not cover.
      const fromSqlite = agent.workingOn.filter((id) => {
        const clientId = baseClient.get(id);
        return clientId === undefined || !fromSource.has(clientId);
      });
      const kept = fromSqlite.filter((id) => itemClient.has(id));
      count.dangling += fromSqlite.length - kept.length;
      const tasks = fromTasks.get(agent.id) ?? [];
      const workingOn = [...tasks, ...kept.filter((id) => !tasks.includes(id))];
      return workingOn.length === agent.workingOn.length &&
        workingOn.every((id, index) => id === agent.workingOn[index])
        ? agent
        : { ...agent, workingOn };
    });
  }
}
