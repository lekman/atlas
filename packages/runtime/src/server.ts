/**
 * A stand-in for `window.claude` backed by the Atlas server, for the
 * sidebar page the server serves at `/sidebar`. It has the same shapes as
 * the artifact runtime, so the sidebar code does not change:
 *
 * - `host:dashboard` tool calls go to `POST /api/host/dashboard/<tool>`,
 *   which the server forwards to the dashboard MCP server it runs.
 * - Stored documents are read and written at `/api/sidebar/doc?path=`, kept
 *   in the server's SQLite. The server's event stream says when one
 *   changes; without a stream the page polls.
 * - A connector the server signs in to itself, such as monday.com, goes to
 *   `POST /api/connectors/<name>/<tool>`. The page's tag names them.
 * - Any other server is a claude.ai connector, which this page cannot
 *   reach. Those calls fail with `server_not_connected` without a request.
 * - `host` fails with `not_granted`, as in the artifact.
 *
 * The parts live in `server/`; this file wires them together.
 */
import { ServerDocs } from "./server/docs";
import { DocFollowers } from "./server/follow";
import { ServerMcp } from "./server/mcp";
import { ServerRequests } from "./server/request";
import type { ServerRuntimeOptions, ServerStream } from "./server/types";
import { SERVER_MARKER } from "./server/types";
import type { ClaudeRuntime } from "./types";

export type { ServerRuntimeOptions, ServerStream } from "./server/types";
export { DASHBOARD_SERVER, SERVER_MARKER } from "./server/types";

/** Builds the runtime that reaches the Atlas server. */
export class ServerRuntimes {
  /** A runtime whose calls go to the Atlas server at `options.base`. */
  static create(options: ServerRuntimeOptions): ClaudeRuntime {
    let base = options.base;
    while (base.endsWith("/")) base = base.slice(0, -1);
    const request = ServerRequests.create(base, options.fetch ?? fetch);
    const followers = new DocFollowers({
      base,
      read: (path) => ServerDocs.read(request, path),
      openStream: options.openStream ?? ServerRuntimes.defaultStream,
      pollMilliseconds: options.pollMilliseconds ?? 30_000,
    });
    const mcp = ServerMcp.create(request, options.connectors);
    const db = ServerDocs.create(request, followers);

    const use = ((name: string) =>
      name === "mcp"
        ? Promise.resolve(mcp)
        : name === "db"
          ? Promise.resolve(db)
          : // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and an Error would add a message that toRuntimeError copies
            Promise.reject({ code: "not_granted" })) as ClaudeRuntime["use"];

    return { use };
  }

  /** An `EventSource` on `url` when the page has one; null otherwise. */
  static defaultStream(url: string): ServerStream | null {
    const EventSourceClass = (
      globalThis as { EventSource?: new (url: string) => ServerStream }
    ).EventSource;
    return EventSourceClass ? new EventSourceClass(url) : null;
  }

  /**
   * The server runtime when the Atlas server served this page, which it marks
   * with a meta tag; null anywhere else. The artifact and the VS Code view
   * never carry the tag, and have `window.claude` besides.
   */
  static forPage(target: unknown): ClaudeRuntime | null {
    if (ServerRuntimes.#marker(target)?.getAttribute("content") !== "server")
      return null;
    const page = target as {
      location?: { origin?: unknown };
      fetch?: typeof fetch;
    };
    const origin = page.location?.origin;
    if (typeof origin !== "string" || typeof page.fetch !== "function")
      return null;
    return ServerRuntimes.create({
      base: origin,
      fetch: page.fetch.bind(target) as typeof fetch,
      connectors: ServerRuntimes.connectorsOf(target),
    });
  }

  /** The connectors the server named in the page's tag. */
  static connectorsOf(target: unknown): string[] {
    const names =
      ServerRuntimes.#marker(target)?.getAttribute("data-connectors");
    return names ? names.split(",") : [];
  }

  static #marker(
    target: unknown,
  ): { getAttribute(name: string): string | null } | null {
    const page = target as {
      document?: {
        querySelector?: (
          selector: string,
        ) => { getAttribute(name: string): string | null } | null;
      };
    } | null;
    return page?.document?.querySelector?.(SERVER_MARKER) ?? null;
  }
}

/** A runtime whose calls go to the Atlas server. Same as `ServerRuntimes.create`. */
export const createServerRuntime = ServerRuntimes.create;

/** The server runtime when the Atlas server served this page, else null. Same as `ServerRuntimes.forPage`. */
export const serverRuntimeFor = ServerRuntimes.forPage;
