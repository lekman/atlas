/**
 * The HTTP API and the event stream (see `api-routes.ts` for the routes).
 *
 * With a task source, every read lays the task database's clients,
 * workstreams and tasks over SQLite (see `task-source.ts`), and the stream
 * sends a `refresh` event whenever they change. With `fakeDevelopment`,
 * the dataset sent to views carries invented development tracking (see
 * `fake-development.ts`), and health says so. With a GitHub reader, real
 * development tracking from gh-events replaces it on every item the reader
 * matches (see `github-reader.ts`). With a session reader, agents' statuses
 * follow the Claude Code sessions on this machine (see `session-source.ts`).
 * With an idle watcher, an agent idle with open work shows a note saying
 * so, and is listed on the digest (see `idle-with-work.ts`). With a backup
 * watcher, a failing backup is on the digest too (see `backup-watcher.ts`).
 */
import type { MessageApi, QuestionService } from "./agent-questions";
import { connectSources, createApiContext } from "./api-context";
import { handleRequest } from "./api-routes";
import type { BackupWatcher } from "./backup-watcher";
import type { ConnectorRoutes } from "./connectors/connector-routes";
import type { DashboardHost } from "./dashboard-host";
import type { AtlasDatabase } from "./database";
import type { Dispatcher } from "./dispatcher";
import type { GithubReader } from "./github-reader";
import type { HerdrWaitingReader } from "./herdr-waiting";
import type { HostNetworkStore } from "./host-network";
import type { NodeLookup, NodeNameLookup } from "./identity";
import type { IdleWatcher } from "./idle-with-work";
import type { PullRequestLookups } from "./pull-request-lookups";
import type { SessionReader } from "./session-source";
import { createSidebarRoutes } from "./sidebar-routes";
import type { TaskCache } from "./task-cache";

export { sequenceHeader } from "./api-reply";

/** What the API is built from. Every source but the database is optional. */
export interface ApiOptions {
  database: AtlasDatabase;
  version: string;
  /**
   * Refuse callers that are neither a machine with a token nor a person
   * named by Tailscale Serve. Off until every machine has its token.
   */
  requireTokens?: boolean;
  /** How a caller's address becomes a Tailscale node. `tailscale whois` by default. */
  lookupNode?: NodeLookup;
  /** How a caller's address becomes a host name, for network reports. `tailscale whois` by default. */
  lookupNodeName?: NodeNameLookup;
  /** Each host's network for Shields. Leave out and the network routes answer 404. */
  hostNetwork?: HostNetworkStore;
  /** The task database's clients, workstreams and tasks. Leave out to serve SQLite alone. */
  tasks?: TaskCache;
  /**
   * Names this run of the server. Sent to every page that opens the stream,
   * so a page that reconnects to a newer run reloads itself.
   */
  build?: string;
  /**
   * Lay invented development tracking over items tracked on GitHub in the
   * dataset views read. Off unless `ATLAS_FAKE_DEVELOPMENT=true`.
   */
  fakeDevelopment?: boolean;
  /** Pull request and issue state from gh-events. Leave out to keep GitHub state off. */
  github?: GithubReader;
  /** Live agent status from Claude Code's session files. Leave out to keep it off. */
  sessions?: SessionReader;
  /** Commander's roster, kept in step with the agents; a change reloads open pages. */
  roster?: { subscribe(listener: () => void): () => void };
  /** The dispatcher, for its digest list. Leave out when it is off. */
  dispatcher?: Dispatcher;
  /**
   * The tasks server's messages, which carry each answer to an agent's
   * question back to the asking session. Leave out to keep answers unsent.
   */
  messages?: MessageApi;
  /** Agents idle with open work. Leave out when live agent status is off. */
  idle?: IdleWatcher;
  /** Agents waiting on a To do list in their Herdr terminal. Leave out when there is no dashboard host. */
  herdr?: HerdrWaitingReader;
  /** The status file the backup job writes, for health. */
  backupStatusFile?: string;
  /** Raises a signal when the backup fails; `close` stops it. Leave out without a status file. */
  backup?: BackupWatcher;
  /** Pull request cards for references in text. Leave out to keep every reference plain. */
  pullRequests?: PullRequestLookups;
  /**
   * The dashboard MCP server the sidebar page's `host:dashboard` calls go
   * to. Leave out when it is not configured; the calls then say so.
   */
  dashboard?: DashboardHost;
  /** The routes of the services this server signs in to. Leave out to have none. */
  connectors?: ConnectorRoutes;
  /** The marked sidebar page `/sidebar` serves, or undefined while there is none. */
  sidebarPage?: () => string | undefined;
  /** The built console page, served at `/console` beside the sidebar. */
  consolePage?: () => string | undefined;
}

/** The API a server answers requests with. */
export interface Api {
  /**
   * Answers a request under `/api/` or to `/mcp`, or returns `undefined` for
   * any other path. `socketAddress` is the connection's remote address.
   * `lookupNode` names the caller's node when the request did not come in
   * over the tailnet.
   */
  handle(
    request: Request,
    socketAddress?: string,
    lookupNode?: NodeLookup,
  ): Promise<Response | undefined>;
  /** How many streams are open. */
  listeners(): number;
  /** Ends every open stream, for a clean shutdown. */
  close(): void;
  /** Questions agents ask the person. */
  questions: QuestionService;
}

/** Builds the API over one database and the sources it is given. */
export function createApi(options: ApiOptions): Api {
  const context = createApiContext(options);
  const { dashboard, sidebarPage, consolePage } = options;
  const sidebar = createSidebarRoutes({
    database: options.database,
    ...(dashboard ? { dashboard } : {}),
    ...(sidebarPage ? { page: sidebarPage } : {}),
    ...(consolePage ? { consolePage } : {}),
    broadcast: context.streams.broadcast,
  });
  const stopSources = connectSources(context);
  return {
    handle: (request, socketAddress, lookupNode = context.lookupNode) =>
      handleRequest(
        { ...context, lookupNode },
        sidebar,
        request,
        socketAddress,
      ),
    listeners: () => context.streams.count(),
    questions: context.questions,
    close() {
      context.questions.stop();
      stopSources();
      context.streams.closeAll();
    },
  };
}
