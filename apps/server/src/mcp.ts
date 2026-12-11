/**
 * The MCP endpoint. Agents reach Atlas here: they report their status, send
 * messages, answer questions and read their work. Every write is an event,
 * so it lands in the log and on the map exactly as a posted event does.
 *
 * The endpoint is stateless: each request gets a fresh server and transport,
 * so nothing is kept between calls and a restart loses nothing.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { registerActivityTool } from "./mcp-activity-tool";
import { registerAgentTools } from "./mcp-agent-tools";
import { registerAnswerTool } from "./mcp-answer-tool";
import { registerAskTools } from "./mcp-ask-tools";
import { mcpContext, type McpOptions } from "./mcp-context";
import { registerOpenQuestionsTool } from "./mcp-open-questions-tool";
import { registerShipTool } from "./mcp-ship-tool";
import { registerVesselTools } from "./mcp-vessel-tools";
import { registerWorkTool } from "./mcp-work-tool";

export type { McpOptions } from "./mcp-context";

const instructions =
  'Atlas is the shared map of agents, clients and work. Call report_status when you start, change what you are doing, wait on someone, or finish. Call launch_vessel when you start a background agent or subagent, and return_vessel when it finishes. Use your agent id from list_agents. Ask the person with ask_question: it returns at once, and the answer comes back to your session as a message. When a piece of work finishes (a pull request merges, a task completes, a deliverable ships), call report_status with status idle, a note that starts with "Done:" and names the work, and a detail that says in plain text what was done, what was checked and what is still open; the person reads it as a Done message under your agent. When an error stops your work, call report_status with status error, the error in the note and what you tried in detail. Do not post a Done message at the end of every reply. Your ship on the Star Map can fly under a name you choose: call name_ship once, if list_agents shows no shipName for you.';

/** An MCP server with every Atlas tool, scoped to the calling machine. */
export function createMcpServer(options: McpOptions): McpServer {
  const server = new McpServer(
    { name: "atlas", version: options.version },
    { instructions },
  );
  const context = mcpContext(options);
  registerAgentTools(server, context);
  registerActivityTool(server, context);
  registerVesselTools(server, context);
  registerShipTool(server, context);
  registerWorkTool(server, context);
  registerOpenQuestionsTool(server, context);
  registerAnswerTool(server, context);
  registerAskTools(server, context);
  return server;
}

/** Whether an Origin names the request's own host. One that is not a URL never does. */
function sameHost(origin: string, url: string): boolean {
  return URL.parse(origin)?.host === new URL(url).host;
}

/**
 * Answers a request to `/mcp`. A request a browser sends from another site
 * carries an Origin that is not this server's own, and is refused, so a
 * page cannot drive the tools through a browser on the tailnet.
 */
export async function handleMcp(
  request: Request,
  options: McpOptions,
): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin && !sameHost(origin, request.url))
    return new Response("Forbidden", { status: 403 });
  const server = createMcpServer(options);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    // The JSON reply is complete once handleRequest returns.
    await server.close();
  }
}
