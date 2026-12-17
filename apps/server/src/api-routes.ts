/**
 * The API's routes. Every view and every agent reads the same routes; the
 * web app is served beside them from the same origin.
 *
 * | Route                   | What it does                                          |
 * | ----------------------- | ----------------------------------------------------- |
 * | GET  /api/health        | Whether the server is up, its version and counts      |
 * | GET  /api/dataset       | Every record, and the last event they include         |
 * | GET  /api/events        | The event log after `?after=<sequence>`, oldest first |
 * | POST /api/events        | Adds one event, writes its effect and streams it      |
 * | GET  /api/stream        | Server-sent events after `?after=`, then each new one |
 * | GET  /api/items/:id/log | One item's log from the task database, newest first   |
 * | GET  /api/agents        | Every agent, its client, work, and live session       |
 * | GET  /api/agents/:id/feed | What an agent reported and asked, newest first      |
 * | GET  /api/pull-requests | A pull request reference's card, `?reference=`       |
 * | GET  /api/digest        | Open questions, idle agents with work, then alerts    |
 * | GET  /api/questions     | Agents' questions, `?state=open,answered,delivered`    |
 * | POST /api/questions/:id/answer | Answers an agent's question; the first wins     |
 * | POST /api/questions/:id/close  | Closes one: answered elsewhere, or withdrawn   |
 * | GET, POST /api/hosts/network   | Each host's network for Shields                |
 * | /api/connectors          | Sign-ins to other services (see `connectors/connector-routes.ts`) |
 * | POST /mcp               | The MCP tools agents call (see `mcp.ts`)              |
 * | GET  /sidebar, /console, /api/host/dashboard/:tool, /api/sidebar/doc | The sidebar and the console as web pages (see `sidebar-routes.ts`) |
 */
import { admit } from "./api-access";
import { agentFeed, agentFeedPath } from "./api-agent-feed";
import { agentList } from "./api-agents";
import type { ApiContext } from "./api-context";
import { eventsAfter, itemLog, itemLogPath, postEvent } from "./api-events";
import { health } from "./api-health";
import { OfflineScript } from "./offline/offline-script";
import { hostNetworkRoute } from "./api-network";
import { pullRequestRoute } from "./api-pull-requests";
import {
  digest,
  listQuestions,
  questionAction,
  questionActionPath,
} from "./api-questions";
import { json, problem, sequenceHeader } from "./api-reply";
import type { Caller } from "./identity";
import type { SidebarRoutes } from "./sidebar-routes";
import { readSnapshot } from "./store";

/** Whether the API answers a path: `/api/`, `/mcp`, and the sidebar pages. */
function isApiPath(pathname: string): boolean {
  return apiPaths.has(pathname) || pathname.startsWith("/api/");
}
const apiPaths = new Set(["/mcp", "/sidebar", "/console", OfflineScript.path]);

/** `GET /api/dataset`, read together with its sequence, so the page knows which events it holds. */
function datasetRoute(context: ApiContext): Response {
  const { dataset, sequence } = readSnapshot(context.database, context.overlay);
  const response = json(context.served(dataset));
  response.headers.set(sequenceHeader, String(sequence));
  return response;
}

/** The routes with an id in the path, or `undefined` for any other path. */
async function pathRoute(
  context: ApiContext,
  request: Request,
  url: URL,
  caller: Caller,
): Promise<Response | undefined> {
  const { database, questions } = context;
  const feed = agentFeedPath.exec(url.pathname);
  if (feed?.[1] && request.method === "GET")
    return json(agentFeed(database, questions, feed[1]));
  const action = questionActionPath.exec(url.pathname);
  if (action?.[1] && action[2] && request.method === "POST")
    return questionAction(
      questions,
      request,
      action[1],
      action[2] as "answer" | "close",
      caller,
    );
  const log = itemLogPath.exec(url.pathname);
  if (log?.[1] && request.method === "GET")
    return itemLog(log[1], context.tasks);
  return undefined;
}

/** The fixed routes, by method and path. */
function fixedRoute(
  context: ApiContext,
  request: Request,
  url: URL,
): Promise<Response> | Response {
  const route = `${request.method} ${url.pathname}`;
  switch (route) {
    case "GET /api/dataset":
      return datasetRoute(context);
    case "GET /api/events":
      return eventsAfter(context.database, url);
    case "POST /api/events":
      return postEvent(request, context.record);
    case "GET /api/agents":
      return json(agentList(context.served(context.read()), context));
    case "GET /api/digest":
      return digest(context.questions, context.idle, context.dispatcher);
    case "GET /api/questions":
      return listQuestions(context.questions, url);
    case "GET /api/pull-requests":
      return pullRequestRoute(context.pullRequests, url);
    case "GET /api/stream":
      return context.streams.open(request);
    default:
      return problem(404, `no route ${route}`);
  }
}

/**
 * Answers a request under `/api/` or to `/mcp`, or returns `undefined` for
 * any other path. `socketAddress` is the connection's remote address.
 */
export async function handleRequest(
  context: ApiContext,
  sidebar: SidebarRoutes,
  request: Request,
  socketAddress?: string,
): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (!isApiPath(url.pathname)) return undefined;
  if (url.pathname === "/api/health" && request.method === "GET")
    return json(health(context));
  const admitted = await admit(
    context,
    request,
    url.pathname === "/mcp",
    socketAddress,
  );
  if ("response" in admitted) return admitted.response;
  const sidebarResponse = await sidebar.handle(request, url);
  if (sidebarResponse) return sidebarResponse;
  const { caller } = admitted;
  const byConnector = await context.connectors?.handle(request, url, caller);
  if (byConnector) return byConnector;
  const byPath = await pathRoute(context, request, url, caller);
  if (byPath) return byPath;
  if (url.pathname === "/api/hosts/network")
    return hostNetworkRoute(request, socketAddress, context);
  return fixedRoute(context, request, url);
}
