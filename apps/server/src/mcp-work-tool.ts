/**
 * The MCP tool that lists an agent's work: what it works on, then the open
 * work for its client, most urgent first.
 */
import { Identifier, priorities, type BacklogItem } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { McpContext } from "./mcp-context";
import { refuse, reply } from "./mcp-reply";

/** The most items `list_my_work` returns, so a reply stays readable. */
const workLimit = 40;

const priorityOrder = Object.fromEntries(
  priorities.map((priority, index) => [priority, index]),
) as Record<BacklogItem["priority"], number>;

/** Open work first by priority, then by the day it is planned for. */
export function byUrgency(left: BacklogItem, right: BacklogItem): number {
  return (
    priorityOrder[left.priority] - priorityOrder[right.priority] ||
    (left.scheduledFor ?? "9999").localeCompare(right.scheduledFor ?? "9999")
  );
}

function summary(item: BacklogItem) {
  return {
    id: item.id,
    title: item.title,
    state: item.state,
    priority: item.priority,
    ...(item.scheduledFor ? { scheduledFor: item.scheduledFor } : {}),
    ...(item.blocked ? { blocked: true } : {}),
    ...(item.tracker ? { tracker: item.tracker.key } : {}),
  };
}

/** Registers list_my_work. */
export function registerWorkTool(
  server: McpServer,
  { read, agentNamed }: McpContext,
) {
  server.registerTool(
    "list_my_work",
    {
      title: "List my work",
      description:
        "What you are working on, then the open work for your client, most urgent first.",
      inputSchema: { agentId: Identifier.describe("Your agent id") },
      annotations: { readOnlyHint: true },
    },
    ({ agentId }) => {
      const dataset = read();
      const agent = agentNamed(dataset, agentId);
      if (!agent) return refuse(`no agent ${agentId}`);
      const clientId = dataset.groups.find(
        (group) => group.id === agent.groupId,
      )?.clientId;
      const workingOn = agent.workingOn
        .map((id) => dataset.items.find((item) => item.id === id))
        .filter((item): item is BacklogItem => item !== undefined);
      const open = dataset.items
        .filter(
          (item) =>
            item.clientId === clientId &&
            item.state !== "done" &&
            !agent.workingOn.includes(item.id),
        )
        .sort(byUrgency);
      return reply({
        agent: { id: agent.id, name: agent.name, status: agent.status },
        clientId,
        workingOn: workingOn.map(summary),
        open: open.slice(0, workLimit).map(summary),
        ...(open.length > workLimit
          ? { moreOpen: open.length - workLimit }
          : {}),
      });
    },
  );
}
