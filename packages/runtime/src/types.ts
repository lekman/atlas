/**
 * The artifact runtime as the sidebar sees it: `window.claude.use("mcp")`
 * and `window.claude.use("db")`. The claude.ai artifact host provides it,
 * and the VS Code extension provides a stand-in with the same shapes, so
 * these types describe both. The VS Code stand-in adds a third capability,
 * `host`, which the artifact rejects.
 */

/**
 * The error codes the runtime rejects with, as the sidebar page of 1 Nov
 * 2026 handles them. The list is closed here; anything else becomes
 * `upstream_error`.
 */
export const ERROR_CODES = [
  "needs_reauth",
  "server_not_connected",
  "selection_required",
  "not_in_manifest",
  "blocked_by_policy",
  "approval_required",
  "server_unavailable",
  "rate_limited",
  "tool_error",
  "not_granted",
  "capability_disabled",
  "capability_removed",
  "upstream_error",
  // The Atlas server's own: a connector it signs in to has no credential that works.
  "connect_in_settings",
] as const;

/** One of the codes a runtime rejects with. */
export type ErrorCode = (typeof ERROR_CODES)[number];

/** A rejected runtime call, in the runtime's own shape. */
export interface RuntimeError {
  code: ErrorCode;
  message?: string;
}

/** What `watchTool` reports each time it calls the tool. */
export type ToolEvent =
  | { type: "data"; result: unknown }
  | { type: "error"; error: unknown };

/** How long the host may answer from its own cache, in milliseconds. */
export interface CacheOptions {
  staleTime?: number;
  gcTime?: number;
}

/** How often a watch calls its tool again. */
export interface WatchOptions {
  /** Call the tool again this many milliseconds after each answer. */
  refetchInterval?: number;
  cache?: CacheOptions;
}

/** How one call uses the host's cache. */
export interface CallOptions {
  /** `false` asks the host not to answer from its cache. */
  cache?: CacheOptions | false;
}

/** `window.claude.use("mcp")`: the tools of the connectors and the local servers. */
export interface McpApi {
  callTool(
    server: string,
    tool: string,
    args?: Record<string, unknown> | null,
    options?: CallOptions,
  ): Promise<unknown>;
  /** Calls the tool now and on every interval; returns a stop function. */
  watchTool(
    server: string,
    tool: string,
    args: Record<string, unknown> | null,
    onEvent: (event: ToolEvent) => void,
    options?: WatchOptions,
  ): () => void;
}

/** A stored document as it was when read. */
export interface DocSnapshot {
  id: string;
  exists: boolean;
  data(): unknown;
}

/** One stored document, to read, replace, delete or follow. */
export interface DocRef {
  get(): Promise<DocSnapshot>;
  set(data: unknown): Promise<unknown>;
  delete(): Promise<unknown>;
  /** Reports the document now and after every write; returns an unsubscribe. */
  onSnapshot(
    onNext: (snapshot: DocSnapshot) => void,
    onError?: (error: unknown) => void,
  ): () => void;
}

/** `window.claude.use("db")`: the documents stored with the page. */
export interface DbApi {
  doc(path: string): DocRef;
}

/** The page is one task's details, in a tab of its own. */
export interface HostMode {
  view: "details";
  /** The task's worklist ref. */
  ref: string;
}

/**
 * `window.claude.use("host")`: features of the editor the page runs in.
 * Only the VS Code extension has it; the artifact rejects with
 * `not_granted`.
 */
export interface HostApi {
  /** Set when the page is a task's details tab rather than the sidebar. */
  mode?: HostMode;
  /** Opens a task's details in a tab of the editor; rejects when it cannot. */
  openDetails(ref: string): Promise<null>;
}

/** `window.claude`. */
export interface ClaudeRuntime {
  use(name: "mcp"): Promise<McpApi>;
  use(name: "db"): Promise<DbApi>;
  use(name: "host"): Promise<HostApi>;
}
