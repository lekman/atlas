import type { AgentStatus, Dataset } from "@atlas/core";

import { type AgentState, agentState } from "./agent-state";
import { type HerdrTerminal, withHerdr } from "./herdr";

/** Herdr's view of an agent, as the Star Map's statuses. Usage limits and offline sessions rest. */
const STATUS: Readonly<Record<AgentState, AgentStatus>> = {
  working: "running",
  waiting: "waiting",
  idle: "idle",
  limited: "idle",
  offline: "idle",
};

/**
 * Lays Herdr's terminals over the Star Map's data. Herdr sees a session
 * live, so for every agent with a running terminal of its name, Herdr's
 * status wins over Atlas's: working, waiting on you (blocked, or done with
 * a question for you), or idle. Agents without a terminal keep Atlas's.
 */
export class MapHerdr {
  /** The dataset with Herdr's statuses on the agents it runs. */
  static overlay(
    dataset: Dataset,
    terminals: readonly HerdrTerminal[],
  ): Dataset {
    if (!terminals.length) return dataset;
    const records = dataset.agents.map((a) => ({
      id: a.id,
      name: a.name,
      clientId: null,
      customer: "",
      host: a.host,
      status: a.status,
      note: a.note,
    }));
    const joined = new Map(withHerdr(records, terminals).map((r) => [r.id, r]));
    let changed = false;
    const agents = dataset.agents.map((agent) => {
      const record = joined.get(agent.id);
      if (!record?.herdr?.some((t) => !t.state || t.state === "live"))
        return agent;
      const status = STATUS[agentState(record)];
      if (status === agent.status) return agent;
      changed = true;
      return { ...agent, status };
    });
    return changed ? { ...dataset, agents } : dataset;
  }
}
