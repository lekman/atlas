import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

import { splitCommand } from "./task-database";

/** How a host reaches an MCP client; tests pass their own. */
export type DashboardConnector = () => Promise<{
  callTool(
    tool: string,
    args: Record<string, unknown>,
  ): Promise<{ isError?: unknown; content?: unknown }>;
  close(): Promise<void>;
  /** Called when the connection ends by itself. */
  onClose(listener: () => void): void;
}>;

/**
 * Starts the command with the MCP SDK's stdio transport. Its stderr is
 * dropped, so nothing the dashboard server prints reaches this log.
 */
export function stdioConnector(
  command: string,
  timeoutMilliseconds = 120_000,
): DashboardConnector {
  const [program, ...programArguments] = splitCommand(command);
  if (!program) throw new Error("ATLAS_DASHBOARD_MCP_COMMAND is empty");
  return async () => {
    const transport = new StdioClientTransport({
      command: program,
      args: programArguments,
      stderr: "ignore",
    });
    const client = new Client({ name: "atlas-server", version: "1" });
    await client.connect(transport);
    return {
      callTool: async (tool, args) =>
        (await client.callTool({ name: tool, arguments: args }, undefined, {
          timeout: timeoutMilliseconds,
        })) as { isError?: unknown; content?: unknown },
      close: () => client.close(),
      onClose(listener) {
        client.onclose = listener;
      },
    };
  };
}
