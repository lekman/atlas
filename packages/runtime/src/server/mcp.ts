/** The server runtime's `mcp`: dashboard tools through the Atlas server. */
import type { McpApi, RuntimeError, ToolEvent, WatchOptions } from "../types";
import { DASHBOARD_SERVER } from "./types";
import type { ServerRequest } from "./types";

/** Codes after which a watch stops calling: the answer will not change. */
const STOP = new Set<string>([
  "not_granted",
  "not_in_manifest",
  "server_not_connected",
]);

/** Builds the `mcp` the server runtime hands out. */
export class ServerMcp {
  /**
   * Tools of `host:dashboard` go to `POST /api/host/dashboard/<tool>`. Any
   * other server is a claude.ai connector, which fails with
   * `server_not_connected` without a request.
   */
  static create(request: ServerRequest): McpApi {
    const mcp: McpApi = {
      async callTool(server, tool, args = null) {
        if (server !== DASHBOARD_SERVER)
          throw { code: "server_not_connected" } satisfies RuntimeError;
        return request(
          "POST",
          `/api/host/dashboard/${encodeURIComponent(tool)}`,
          args ?? {},
        );
      },
      watchTool(server, tool, args, onEvent, watch?: WatchOptions) {
        let stopped = false;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const schedule = (again: boolean) => {
          if (!stopped && again && watch?.refetchInterval)
            timer = setTimeout(run, watch.refetchInterval);
        };
        const run = () => {
          mcp.callTool(server, tool, args).then(
            (result) => {
              if (stopped) return;
              onEvent({ type: "data", result } satisfies ToolEvent);
              schedule(true);
            },
            (error: unknown) => {
              if (stopped) return;
              onEvent({ type: "error", error });
              const code = (error as { code?: unknown } | null)?.code;
              schedule(!(typeof code === "string" && STOP.has(code)));
            },
          );
        };
        run();
        return () => {
          stopped = true;
          if (timer) clearTimeout(timer);
        };
      },
    };
    return mcp;
  }
}
