import type { ServedTools } from "@atlas/dashboard-host-adapters";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

/**
 * The host as an MCP server named "dashboard", version 1.0.0, as the Python
 * host introduced itself. Tool calls run side by side, so a ping still gets
 * through while a long call waits.
 */
export class DashboardMcpServer {
  /** An MCP server over the tools, not yet connected to a transport. */
  static create(tools: ServedTools): Server {
    const server = new Server(
      { name: "dashboard", version: "1.0.0" },
      { capabilities: { tools: {} } },
    );
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: tools.list,
    }));
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const answer = await tools.call(
        request.params.name,
        request.params.arguments ?? {},
      );
      return { ...answer };
    });
    // The SDK answers "Method not found"; the Python host named the method.
    server.fallbackRequestHandler = async (request) => {
      throw Object.assign(new Error(`method not found: ${request.method}`), {
        code: -32601,
      });
    };
    return server;
  }
}
