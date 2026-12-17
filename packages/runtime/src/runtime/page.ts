/** Which runtime the page this code runs in has. */
import { ServerRuntimes } from "../server";
import type { ClaudeRuntime } from "../types";
import type { RuntimeOptions } from "./types";

/** The runtime a page offers, and the options a `Runtime` over it takes. */
export interface PageHost {
  host: ClaudeRuntime | null;
  options: RuntimeOptions;
}

/** Finds the runtime of a page. */
export class PageHosts {
  /**
   * `window.claude` in the artifact and the VS Code view; the Atlas
   * server's when the server served the page (see `server.ts`), with the
   * connectors the page names; otherwise none.
   */
  static find(target: unknown): PageHost {
    const claude = (target as { claude?: unknown } | null)?.claude;
    const usable =
      typeof claude === "object" &&
      claude !== null &&
      typeof (claude as { use?: unknown }).use === "function";
    if (usable) return { host: claude as ClaudeRuntime, options: {} };
    const server = ServerRuntimes.forPage(target);
    return server
      ? {
          host: server,
          options: { connectors: ServerRuntimes.connectorsOf(target) },
        }
      : { host: null, options: {} };
  }
}
