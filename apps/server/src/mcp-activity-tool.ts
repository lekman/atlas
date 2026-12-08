/**
 * The MCP tool the collector calls: what a session is doing now and how
 * full its context is. A reading is laid over the agent and never stored.
 */
import { activities, Identifier } from "@atlas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

import type { McpContext } from "./mcp-context";
import { refuse, reply } from "./mcp-reply";

/** Registers report_activity. */
export function registerActivityTool(
  server: McpServer,
  { read, agentNamed, activity, onActivityChange }: McpContext,
) {
  server.registerTool(
    "report_activity",
    {
      title: "Report activity",
      description:
        "For the collector: what a session is doing now, from its last tool, and how many tokens its context holds. It is shown beside the agent and is not kept: a reading counts for 30 minutes.",
      inputSchema: {
        agentId: Identifier.describe("The agent id, from list_agents"),
        activity: z
          .enum(activities)
          .nullable()
          .describe("What the session's last tool was for, or null for none"),
        contextTokens: z
          .number()
          .int()
          .nonnegative()
          .max(10_000_000)
          .nullable()
          .describe("Tokens in the context at the last turn, or null"),
      },
    },
    ({ agentId, activity: now, contextTokens }) => {
      if (!activity) return refuse("activity is not kept on this server");
      if (!agentNamed(read(), agentId)) return refuse(`no agent ${agentId}`);
      const changed = activity.set(agentId, { activity: now, contextTokens });
      if (changed) onActivityChange?.();
      return reply({ changed });
    },
  );
}
