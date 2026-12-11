/**
 * The MCP tools for agents themselves: list the agents, report a status and
 * send a message from one agent to another.
 */
import { agentStatuses, Identifier } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { attempt, refuse, reply } from "./mcp-reply";
import { canSee } from "./machines";
import { ShipNames } from "./ship-names";
import { summariseUnknownClaims } from "./task-source";

/** Registers list_agents, report_status and send_message. */
export function registerAgentTools(server: McpServer, context: McpContext) {
  registerListAgents(server, context);
  registerReportStatus(server, context);
  registerSendMessage(server, context);
}

function registerListAgents(
  server: McpServer,
  { database, read, machine, unknownClaims }: McpContext,
) {
  server.registerTool(
    "list_agents",
    {
      title: "List agents",
      description:
        "Every agent Atlas knows, with its id, client, host and status. Find your own id here. unknownClaimers lists the names task claims used that match no agent: claim with your agent id or name.",
      annotations: { readOnlyHint: true },
    },
    () => {
      const dataset = read();
      const clientOf = new Map(
        dataset.groups.map((group) => [group.id, group.clientId]),
      );
      const ships = ShipNames.all(database);
      return reply({
        agents: dataset.agents
          .filter((agent) => canSee(machine, clientOf.get(agent.groupId) ?? ""))
          .map((agent) => ({
            id: agent.id,
            name: agent.name,
            ...(ships.has(agent.id) ? { shipName: ships.get(agent.id) } : {}),
            clientId: clientOf.get(agent.groupId),
            host: agent.host,
            status: agent.status,
            note: agent.note,
            ...(agent.parentId ? { parentId: agent.parentId } : {}),
          })),
        unknownClaimers: summariseUnknownClaims(
          unknownClaims().filter((claim) => canSee(machine, claim.clientId)),
        ),
      });
    },
  );
}

function registerReportStatus(
  server: McpServer,
  { read, record, agentNamed }: McpContext,
) {
  server.registerTool(
    "report_status",
    {
      title: "Report status",
      description:
        'Tell Atlas what you are doing. Use waiting when you need the person, blocked when something else stops you, and idle when you are done. When a piece of work finishes, use idle with a note starting "Done:" and the full account in detail; when an error stops you, use error with what you tried in detail. Each shows as a message under the agent.',
      inputSchema: {
        agentId: Identifier.describe("Your agent id, from list_agents"),
        status: z.enum(agentStatuses),
        note: z
          .string()
          .min(1)
          .max(280)
          .describe("One line on what you are doing, as the map shows it"),
        detail: z
          .string()
          .min(1)
          .max(4000)
          .optional()
          .describe(
            "The full account for the person, such as what the finished work did, in plain text",
          ),
      },
    },
    ({ agentId, status, note, detail }) =>
      attempt(() => {
        if (!agentNamed(read(), agentId)) return refuse(`no agent ${agentId}`);
        const stored = record({
          type: "status-change",
          agentId,
          to: status,
          text: note,
          ...(detail ? { detail } : {}),
        });
        return reply({ recorded: stored.sequence });
      }),
  );
}

function registerSendMessage(
  server: McpServer,
  { read, record, agentNamed }: McpContext,
) {
  server.registerTool(
    "send_message",
    {
      title: "Send a message",
      description:
        "Send a short message from one agent to another. It is drawn on the map and kept in the log.",
      inputSchema: {
        from: Identifier.describe("Your agent id"),
        to: Identifier.describe("The agent id it is for"),
        text: z.string().min(1).max(280),
      },
    },
    ({ from, to, text }) => {
      const dataset = read();
      for (const agentId of [from, to])
        if (!agentNamed(dataset, agentId)) return refuse(`no agent ${agentId}`);
      return attempt(() =>
        reply({
          recorded: record({ type: "agent-message", from, to, text }).sequence,
        }),
      );
    },
  );
}
