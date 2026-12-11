import { type AtlasEvent, type Dataset, ShipName } from "@atlas/core";

/**
 * The events that turn one reading of Atlas's dataset into the next, for a
 * view that reads the dataset again and again instead of receiving events:
 * each agent whose status changed. An agent that comes or goes, or a client
 * or workstream that changes, changes the scene itself, which `sameShape`
 * reports so the view can start again.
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
   * Whether both readings have the same frame for the scene: the same
   * agents, by the same names and ship names in the same groups, and the
   * same clients and workstreams, named and ordered the same. Statuses, tasks and the work
   * each agent does may differ; the running scene changes in place for them.
   */
  static sameShape(before: Dataset, after: Dataset): boolean {
    const ids = (d: Dataset) =>
      [
        ...d.agents.map((a) => [
          "a",
          a.id,
          a.name,
          ShipName.of(a),
          a.groupId,
          a.parentId,
        ]),
        ...d.groups.map((g) => ["g", g.id, g.clientId]),
        ...d.clients.map((c) => ["c", c.id, c.name, c.home === true]),
        ...d.workstreams.map((w) => ["w", w.id, w.clientId, w.title, w.order]),
      ]
        .map((parts) => JSON.stringify(parts))
        .sort()
        .join(",");
    return ids(before) === ids(after);
  }
}
