// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The dashboard MCP server, for the sidebar page the server serves. In the
 * Claude desktop app the sidebar reaches it as the local server
 * `host:dashboard`; here the Atlas server starts it over stdio and forwards
 * the sidebar's calls, only for the tools the sidebar uses
 * (`dashboard-tools.ts`).
 *
 * The process starts on the first call and again on the next call after it
 * exits (`dashboard-connector.ts`).
 */
import type { DashboardConnector } from "./dashboard-connector";
import type { DashboardTool } from "./dashboard-tools";

export { type DashboardConnector, stdioConnector } from "./dashboard-connector";
export {
  dashboardTools,
  type DashboardTool,
  isDashboardTool,
} from "./dashboard-tools";

/** A call's outcome: the tool's result as MCP sent it, or why there is none. */
export type DashboardAnswer =
  | { ok: true; result: unknown }
  | {
      ok: false;
      code: "server_unavailable" | "tool_error";
      message: string;
    };

/** The dashboard server as the sidebar's routes use it: a tool call, and a close. */
export interface DashboardHost {
  call(
    tool: DashboardTool,
    args: Record<string, unknown>,
  ): Promise<DashboardAnswer>;
  close(): Promise<void>;
}

/** The text of an error result, which the dashboard server writes for a person. */
function errorText(content: unknown): string {
  if (!Array.isArray(content)) return "the dashboard server reported an error";
  const text = content
    .map((part: unknown) => {
      const value = (part as { text?: unknown } | null)?.text;
      return typeof value === "string" ? value : "";
    })
    .join(" ")
    .trim();
  return text.slice(0, 500) || "the dashboard server reported an error";
}

/**
 * The dashboard server behind one connector. A call starts the server when
 * none runs, and a call that fails drops it, so the next call starts it
 * again. A tool's own error comes back as `tool_error`, in its words.
 */
export function createDashboardHost(
  connect: DashboardConnector,
): DashboardHost {
  let connection: ReturnType<DashboardConnector> | null = null;

  function connected() {
    if (!connection) {
      const opening = connect();
      connection = opening;
      opening.then(
        (open) =>
          open.onClose(() => {
            if (connection === opening) connection = null;
          }),
        () => {
          if (connection === opening) connection = null;
        },
      );
    }
    return connection;
  }

  return {
    async call(tool, args) {
      let open: Awaited<ReturnType<DashboardConnector>>;
      try {
        open = await connected();
      } catch {
        return {
          ok: false,
          code: "server_unavailable",
          message: "the dashboard server did not start",
        };
      }
      try {
        const result = await open.callTool(tool, args);
        if (result.isError)
          return {
            ok: false,
            code: "tool_error",
            message: errorText(result.content),
          };
        return { ok: true, result };
      } catch {
        // A failed call may mean the process is gone; start it next time.
        connection = null;
        // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: the call already failed and the answer says so; closing a server that is gone can fail too
        await open.close().catch(() => undefined);
        return {
          ok: false,
          code: "server_unavailable",
          message: "the dashboard server did not answer",
        };
      }
    },
    async close() {
      const open = connection;
      connection = null;
      // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: a connection that never opened has nothing to close, and the call that opened it reported the failure
      if (open) await (await open.catch(() => null))?.close();
    },
  };
}
