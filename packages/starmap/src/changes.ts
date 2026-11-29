import type { AtlasEvent, Dataset } from "@atlas/core";

/**
 * The events that turn one reading of Atlas's dataset into the next, for a
 * view that reads the dataset again and again instead of receiving events:
 * each agent whose status changed. An agent that comes or goes changes the
 * fleet itself, which `sameAgents` reports so the view can start again.
 */
export class DatasetChanges {
  /** A status-change event for each agent whose status differs between the readings. */
  static events(before: Dataset, after: Dataset): AtlasEvent[] {
    const was = new Map(before.agents.map((a) => [a.id, a.status]));
    return after.agents
      .filter(
        (agent) => was.has(agent.id) && was.get(agent.id) !== agent.status,
      )
      .map((agent) => ({
        type: "status-change",
        agentId: agent.id,
        to: agent.status,
        text: agent.note || agent.status,
      }));
  }

  /**
   * Whether both readings lay out the same way: the same agents in the same
   * groups working on the same tasks, the same clients and workstreams, and
   * the same open items in the same places. Only status may differ.
   */
  static sameAgents(before: Dataset, after: Dataset): boolean {
    const ids = (d: Dataset) =>
      [
        ...d.agents.map(
          (a) => `a:${a.id}:${a.groupId}:${a.workingOn.join("+")}`,
        ),
        ...d.groups.map((g) => `g:${g.id}:${g.clientId}`),
        ...d.clients.map((c) => `c:${c.id}`),
        ...d.workstreams.map((w) => `w:${w.id}:${w.clientId}`),
        ...d.items.map(
          (i) => `i:${i.id}:${i.clientId}:${i.workstreamId ?? ""}`,
        ),
      ]
        .sort()
        .join(",");
    return ids(before) === ids(after);
  }
}
