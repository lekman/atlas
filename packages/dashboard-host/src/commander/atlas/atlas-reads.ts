import { Times } from "../../core/times";
import type { TasksConfiguration } from "../../core/types";
import { type PythonDict, PythonValues } from "../python-values";
import type { CommanderToolPorts } from "../types";

/** The ports reading the Atlas server needs. */
export type AtlasReadPorts = Pick<
  CommanderToolPorts,
  "atlas" | "tasks" | "clock"
>;

/** How long Radar's day may take, the whole request (curl's --max-time). */
const DAY_DEADLINE_SECONDS = 3;
const AGENT_ID = /^[a-z0-9][a-z0-9-]{0,95}$/;

/**
 * Reads from the Atlas server for the console: each host's network, the
 * agents, one agent's feed, the map's data and Radar's day.
 */
export class AtlasReads {
  /** How long Radar's day may take, in seconds. */
  static readonly DAY_DEADLINE_SECONDS = DAY_DEADLINE_SECONDS;

  /** @param ports the Atlas server, the task database's client map, and the time */
  constructor(private readonly ports: AtlasReadPorts) {}

  /** `host_network`: each host's network, {hosts: [{host, reportedAt, report, tailscale}]}. */
  hostNetwork(): Promise<unknown> {
    return this.ports.atlas.network();
  }

  /** `agents`: every agent, with its client as the page's customer key and its tasks as worklist refs. */
  async agents(): Promise<PythonDict> {
    const result = await this.ports.atlas.get("/api/agents");
    const clients = await this.clients();
    for (const agent of PythonValues.items(
      PythonValues.get(result, "agents"),
    )) {
      const row = AtlasReads.assignable(agent);
      const clientId = PythonValues.get(row, "clientId");
      row.customer =
        typeof clientId === "string" && Object.hasOwn(clients, clientId)
          ? clients[clientId]
          : "other";
      row.refs = PythonValues.items(PythonValues.get(row, "workingOn"))
        .filter((id) => typeof id === "string")
        .map((id) => `db:${id}`);
    }
    const answer = result as PythonDict;
    answer.fetchedAt = Times.iso(this.ports.clock.now());
    return answer;
  }

  /** `agent_feed`: one agent's status reports and questions, newest first. */
  async agentFeed(args: PythonDict): Promise<PythonDict> {
    const agent = PythonValues.text(args.agentId);
    if (!AGENT_ID.test(agent))
      throw new Error("agentId must be an Atlas agent id");
    const result = AtlasReads.assignable(
      await this.ports.atlas.get(`/api/agents/${agent}/feed`),
    );
    result.fetchedAt = Times.iso(this.ports.clock.now());
    return result;
  }

  /**
   * `atlas_map`: clients, groups, agents and workstreams as served, and only
   * the open work items, without their history or summary.
   */
  async map(): Promise<PythonDict> {
    const seen: Record<string, string> = {};
    const dataset = await this.ports.atlas.get("/api/dataset", seen);
    if (!PythonValues.isDict(dataset) || !Array.isArray(dataset.items))
      throw new Error("Atlas's dataset had no items");
    dataset.items = dataset.items
      .filter((item) => PythonValues.isDict(item) && item.state !== "done")
      .map((item) => {
        const copy: PythonDict = { ...(item as PythonDict), history: [] };
        delete copy.summary;
        return copy;
      });
    const systems = { ...(await this.clients()) };
    const sequence = seen["x-atlas-sequence"] ?? "";
    return {
      dataset,
      systems,
      sequence: /^[0-9]+$/.test(sequence) ? Number(sequence) : null,
      stats: await this.stats(),
      fetchedAt: Times.iso(this.ports.clock.now()),
    };
  }

  /** The map's stats cards from /api/stats, or null when they can't be read, so the map still draws. */
  async stats(): Promise<unknown> {
    let stats: unknown = null;
    try {
      stats = await this.ports.atlas.get("/api/stats");
    } catch {
      // any failure leaves the cards out, never the map
    }
    return PythonValues.isDict(stats) && PythonValues.isDict(stats.pilot)
      ? stats
      : null;
  }

  /** `atlas_day`: today in Commander's day report, without money; null when Atlas has none. */
  async day(): Promise<PythonDict> {
    const answer = await this.ports.atlas.getWithin(
      "/api/day",
      DAY_DEADLINE_SECONDS,
    );
    const day = PythonValues.isDict(answer)
      ? PythonValues.get(answer, "day")
      : null;
    const systems = { ...(await this.clients()) };
    return {
      day:
        PythonValues.isDict(day) && typeof day.date === "string" ? day : null,
      systems,
      fetchedAt: Times.iso(this.ports.clock.now()),
    };
  }

  /** tasks.json's clients, or none: `(config() or {"clients": {}}).get("clients") or {}`. */
  private async clients(): Promise<Record<string, unknown>> {
    const configuration: TasksConfiguration | null =
      await this.ports.tasks.configuration();
    const clients = PythonValues.either(configuration?.clients, {});
    return PythonValues.isDict(clients) ? clients : {};
  }

  /** A dict the tool adds fields to; Python's words for anything else. */
  private static assignable(value: unknown): PythonDict {
    if (!PythonValues.isDict(value))
      throw new Error(
        `'${PythonValues.typeName(value)}' object does not support item assignment`,
      );
    return value;
  }
}
