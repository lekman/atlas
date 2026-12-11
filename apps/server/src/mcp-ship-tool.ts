/**
 * The MCP tool an agent names its ship with: a label on the Star Map the
 * agent picks for itself.
 */
import { Identifier, shipNameLimit } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { refuse, reply } from "./mcp-reply";
import { ShipNames } from "./ship-names";

/** Registers name_ship. */
export function registerShipTool(
  server: McpServer,
  { database, read, agentNamed, onActivityChange }: McpContext,
) {
  server.registerTool(
    "name_ship",
    {
      title: "Name your ship",
      description:
        "Choose the name your ship flies under on the Star Map, in the spirit of the Culture ships in Iain M. Banks's novels: dry, and about what you do, your mood or your philosophy. Invent your own. Name no client, person or project. It is a label only: your agent name and message address stay the same.",
      inputSchema: {
        agentId: Identifier.describe("Your agent id, from list_agents"),
        name: z
          .string()
          .trim()
          .min(1)
          .max(shipNameLimit)
          .nullable()
          .describe("The ship's name, or null to fly under your agent name"),
      },
    },
    ({ agentId, name }) => {
      if (!agentNamed(read(), agentId)) return refuse(`no agent ${agentId}`);
      if (name !== null && ShipNames.takenBy(database, name, agentId))
        return refuse("another ship already has that name");
      ShipNames.set(database, agentId, name);
      onActivityChange?.();
      return reply({ agentId, name });
    },
  );
}
