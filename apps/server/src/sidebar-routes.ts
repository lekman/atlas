/**
 * The sidebar as a web page: the page itself at `/sidebar`, and the routes
 * its server runtime (`packages/runtime/src/server.ts`) calls in place of
 * the artifact runtime.
 *
 * | Route                            | What it does                                           |
 * | -------------------------------- | ------------------------------------------------------ |
 * | GET    /sidebar                  | The built sidebar page, marked as served by Atlas      |
 * | GET    /console                  | The built console page, marked the same way            |
 * | GET    /offline.js              | The service worker that keeps copies for offline use   |
 * | POST   /api/host/dashboard/:tool | Calls one allowed tool on the dashboard MCP server     |
 * | GET    /api/sidebar/doc?path=    | One stored document, with its version                  |
 * | PUT    /api/sidebar/doc?path=    | Replaces it, and tells open pages its new version      |
 * | DELETE /api/sidebar/doc?path=    | Deletes it, and tells open pages                       |
 *
 * The pages are in `sidebar-page.ts`, the documents in
 * `sidebar-documents.ts` and the tool calls in `sidebar-tool.ts`.
 */
import type { DashboardHost } from "./dashboard-host";
import type { AtlasDatabase } from "./database";
import { OfflineScript } from "./offline/offline-script";
import { documentRoute } from "./sidebar-documents";
import { servePage } from "./sidebar-page";
import { callTool } from "./sidebar-tool";

export { markPage, sidebarPageFile } from "./sidebar-page";

/** What the sidebar's routes need from the server. */
export interface SidebarRoutesOptions {
  database: AtlasDatabase;
  /** The dashboard MCP server. Leave out when it is not configured here. */
  dashboard?: DashboardHost;
  /** The marked page, or undefined when there is none to serve. */
  page?: () => string | undefined;
  /** The marked console page, which uses the same tool and document routes. */
  consolePage?: () => string | undefined;
  /** Sends a stream frame to every open page. */
  broadcast: (frame: string) => void;
}

/** The sidebar's routes, as the API asks them. */
export interface SidebarRoutes {
  /** Answers a sidebar route, or returns `undefined` for any other path. */
  handle(request: Request, url: URL): Promise<Response | undefined>;
}

const toolPrefix = "/api/host/dashboard/";

/** The sidebar's routes over one database and, when set up, one dashboard server. */
export function createSidebarRoutes({
  database,
  dashboard,
  page,
  consolePage,
  broadcast,
}: SidebarRoutesOptions): SidebarRoutes {
  const document = documentRoute(database, broadcast);
  const pages: Record<
    string,
    [(() => string | undefined) | undefined, string]
  > = {
    "/sidebar": [page, "sidebar"],
    "/console": [consolePage, "console"],
  };
  return {
    async handle(request, url) {
      const served = pages[url.pathname];
      if (served) return servePage(request, served[0], served[1]);
      if (url.pathname === OfflineScript.path) return OfflineScript.serve();
      if (url.pathname === "/api/sidebar/doc") return document(request, url);
      if (url.pathname.startsWith(toolPrefix))
        return callTool(
          request,
          url.pathname.slice(toolPrefix.length),
          dashboard,
        );
      return undefined;
    },
  };
}
