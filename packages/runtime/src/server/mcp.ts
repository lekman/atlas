// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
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

/** How soon a watch asks again while its connector has no working sign-in, so a panel fills soon after Settings. */
const SIGN_IN_MILLISECONDS = 15_000;

/** Builds the `mcp` the server runtime hands out. */
export class ServerMcp {
  /**
   * Tools of `host:dashboard` go to `POST /api/host/dashboard/<tool>`, and
   * those of `connectors` to `POST /api/connectors/<name>/<tool>`. Any other server is a claude.ai connector, which fails with
   * `server_not_connected` without a request.
   */
  static create(
    request: ServerRequest,
    connectors: readonly string[] = [],
  ): McpApi {
    const mcp: McpApi = {
      async callTool(server, tool, args = null) {
        const path =
          server === DASHBOARD_SERVER
            ? "/api/host/dashboard"
            : `/api/connectors/${encodeURIComponent(server)}`;
        if (server !== DASHBOARD_SERVER && !connectors.includes(server))
          throw { code: "server_not_connected" } satisfies RuntimeError;
        return request(
          "POST",
          `${path}/${encodeURIComponent(tool)}`,
          args ?? {},
        );
      },
      watchTool(server, tool, args, onEvent, watch?: WatchOptions) {
        let stopped = false;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const schedule = (
          again: boolean,
          soonest = Number.POSITIVE_INFINITY,
        ) => {
          if (!stopped && again && watch?.refetchInterval)
            timer = setTimeout(run, Math.min(watch.refetchInterval, soonest));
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
              schedule(
                !(typeof code === "string" && STOP.has(code)),
                code === "connect_in_settings"
                  ? SIGN_IN_MILLISECONDS
                  : undefined,
              );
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
