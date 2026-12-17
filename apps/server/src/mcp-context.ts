/**
 * What every MCP tool reads from: the options the endpoint is given, and
 * the scope of the calling machine worked out once per request.
 */
import type { Agent, AtlasEvent, Dataset } from "@atlas/core";

import type { AgentActivity } from "./agent-activity";
import type { QuestionService } from "./agent-questions";
import type { AtlasDatabase } from "./database";
import { canSee, type Machine } from "./machines";
import { readDataset, type Overlay, type StoredEvent } from "./store";
import type { UnknownClaim } from "./task-source";

/** What the MCP endpoint needs from the server. */
export interface McpOptions {
  database: AtlasDatabase;
  version: string;
  /** Stores an event and streams it to every open view. */
  record(event: AtlasEvent): StoredEvent;
  /** The calling machine. Its scope limits what the tools show and change. */
  machine?: Machine;
  /** Laid over the SQLite dataset before a tool reads it: the task database's tasks. */
  overlay?: Overlay;
  /** Claims in the task database that name no agent Atlas knows. */
  unknownClaims?: () => UnknownClaim[];
  /** Questions agents ask the person. */
  questions?: QuestionService;
  /** What agents' sessions are doing, from the collector. Without it report_activity is refused. */
  activity?: AgentActivity;
  /** Called when a reading changes what a view shows. */
  onActivityChange?: () => void;
}

/** The options, with the reads every tool shares. */
export interface McpContext extends McpOptions {
  unknownClaims: () => UnknownClaim[];
  /** The dataset with the overlay laid over it, read fresh for each call. It holds no task the calling machine may not see. */
  read(): Dataset;
  /** Whether the calling machine may see a client. */
  visible(clientId: string): boolean;
  /** Who answers through this connection: the machine, or the local server. */
  answerer: string;
  /** An agent the calling machine may see. One outside its scope reads as missing. */
  agentNamed(dataset: Dataset, agentId: string): Agent | undefined;
}

/** The context the tools of one request share. */
export function mcpContext(options: McpOptions): McpContext {
  const { database, overlay, machine } = options;
  const clientOfAgent = (dataset: Dataset, agentId: string) => {
    const agent = dataset.agents.find((candidate) => candidate.id === agentId);
    return dataset.groups.find((group) => group.id === agent?.groupId)
      ?.clientId;
  };
  return {
    ...options,
    unknownClaims: options.unknownClaims ?? (() => []),
    read: () => {
      const dataset = readDataset(database, overlay);
      if (!machine) return dataset;
      const items = dataset.items.filter((item) =>
        canSee(machine, item.clientId),
      );
      return { ...dataset, items };
    },
    visible: (clientId) => canSee(machine, clientId),
    answerer: machine ? `machine:${machine.id}` : "atlas",
    agentNamed: (dataset, agentId) => {
      const clientId = clientOfAgent(dataset, agentId);
      if (clientId === undefined || !canSee(machine, clientId))
        return undefined;
      return dataset.agents.find((agent) => agent.id === agentId);
    },
  };
}
