/** Which runtime the page this code runs in has. */
import { serverRuntimeFor } from "../server";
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
   * server's when the server served the page (see `server.ts`), without
   * connectors; otherwise none.
   */
  static find(target: unknown): PageHost {
    const claude = (target as { claude?: unknown } | null)?.claude;
    const usable =
      typeof claude === "object" &&
      claude !== null &&
      typeof (claude as { use?: unknown }).use === "function";
    if (usable) return { host: claude as ClaudeRuntime, options: {} };
    const server = serverRuntimeFor(target);
    return server
      ? { host: server, options: { connectors: false } }
      : { host: null, options: {} };
  }
}
