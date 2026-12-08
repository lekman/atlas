/**
 * The MCP tools for vessels: a background agent or subagent shown as a
 * small vessel launched from its parent, and returned when it finishes.
 */
import { Identifier } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { attempt, refuse, reply } from "./mcp-reply";
import { canSee } from "./machines";

/** Registers launch_vessel and return_vessel. */
export function registerVesselTools(server: McpServer, context: McpContext) {
  registerLaunchVessel(server, context);
  registerReturnVessel(server, context);
}

const launchInput = {
  parentId: Identifier.describe("The agent that launches it: your agent id"),
  vesselId: Identifier.describe(
    "A new id for the vessel, unique in Atlas, such as your id and its task",
  ),
  name: z
    .string()
    .min(1)
    .max(80)
    .describe("A short name for the vessel, as the map shows it"),
  workingOn: z
    .array(Identifier)
    .max(10)
    .optional()
    .describe(
      "Backlog item ids it works, from list_my_work. Leave out to keep it beside you",
    ),
  note: z
    .string()
    .min(1)
    .max(280)
    .describe("One line on what the vessel is doing"),
};

function registerLaunchVessel(
  server: McpServer,
  { read, record, machine, agentNamed }: McpContext,
) {
  server.registerTool(
    "launch_vessel",
    {
      title: "Launch a vessel",
      description:
        "Show a background agent or subagent you start as a small vessel launched from you. It works the items you name, then call return_vessel when it finishes.",
      inputSchema: launchInput,
    },
    ({ parentId, vesselId, name, workingOn, note }) => {
      const dataset = read();
      if (!agentNamed(dataset, parentId)) return refuse(`no agent ${parentId}`);
      for (const itemId of workingOn ?? []) {
        const item = dataset.items.find((candidate) => candidate.id === itemId);
        if (!item || !canSee(machine, item.clientId))
          return refuse(`no item ${itemId}`);
      }
      return attempt(() =>
        reply({
          recorded: record({
            type: "agent-launched",
            agentId: vesselId,
            parentId,
            name,
            ...(workingOn ? { workingOn } : {}),
            text: note,
          }).sequence,
        }),
      );
    },
  );
}

function registerReturnVessel(
  server: McpServer,
  { read, record, agentNamed }: McpContext,
) {
  server.registerTool(
    "return_vessel",
    {
      title: "Return a vessel",
      description:
        "A vessel you launched has finished. It flies back to you and leaves the map.",
      inputSchema: {
        vesselId: Identifier.describe("The id you gave it in launch_vessel"),
        note: z
          .string()
          .min(1)
          .max(280)
          .describe("One line on what it found or did"),
      },
    },
    ({ vesselId, note }) => {
      if (!agentNamed(read(), vesselId)) return refuse(`no agent ${vesselId}`);
      return attempt(() =>
        reply({
          recorded: record({
            type: "agent-returned",
            agentId: vesselId,
            text: note,
          }).sequence,
        }),
      );
    },
  );
}
