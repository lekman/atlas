/**
 * The one place the sidebar touches `window.claude`. Components get a
 * `Runtime` and never the host object, so stories and tests run against
 * `createFakeRuntime` instead. The parts live in `runtime/`.
 */
import type { Host } from "./host";
import { EditorHost } from "./runtime/editor";
import { ErrorText } from "./runtime/error-text";
import { Feed } from "./runtime/feed";
import { Follow } from "./runtime/follow";
import { PageHosts } from "./runtime/page";
import { Requests } from "./runtime/requests";
import { ToolResults } from "./runtime/results";
import type * as Shapes from "./runtime/types";
import type * as Api from "./types";

export { toRuntimeError } from "./errors";
export type { FeedOptions, FeedState, RuntimeOptions } from "./runtime/types";

/** Codes that mean the connector is not usable here at all. Same as `ErrorText.unauthorised`. */
export const UNAUTHORISED = ErrorText.unauthorised;
/** The sentence the sidebar shows for an error from `server`. Same as `ErrorText.describe`. */
export const describeError = ErrorText.describe;
/** The data inside a tool result. Same as `ToolResults.data`. */
export const toolData = ToolResults.data;
/** When the host answered from its cache, the time that answer was stored. Same as `ToolResults.cachedAt`. */
export const cachedAt = ToolResults.cachedAt;

/** Typed access to the page's runtime: tools, stored documents and the editor host. */
export class Runtime {
  readonly #host: Api.ClaudeRuntime | null;
  readonly #now: () => Date;
  readonly #connectors: boolean | readonly string[];

  /** A runtime over `host`, or one where every call fails when it is null. */
  constructor(
    host: Api.ClaudeRuntime | null,
    options: Shapes.RuntimeOptions = {},
  ) {
    this.#host = host;
    // biome-ignore lint/plugin/@lekman/biome-config/logic-takes-now: the runtime is the page's edge; it reads the clock only when the caller passes no now, and tests pass one
    this.#now = options.now ?? (() => new Date());
    this.#connectors = host === null ? false : (options.connectors ?? true);
  }

  /**
   * The runtime of the page this code runs in (see `PageHosts.find`). With
   * none, every call fails with `not_granted`, which the sidebar shows as
   * "not available in this view".
   */
  static fromWindow(target: unknown = globalThis): Runtime {
    const page = PageHosts.find(target);
    return new Runtime(page.host, page.options);
  }

  /** Whether the page has a runtime at all. */
  get present(): boolean {
    return this.#host !== null;
  }

  /** Whether every claude.ai connector can answer in this page. */
  get connectors(): boolean {
    return this.#connectors === true;
  }

  /** Whether this connector, by its name in claude.ai, can answer in this page. */
  hasConnector(name: string): boolean {
    return typeof this.#connectors === "boolean"
      ? this.#connectors
      : this.#connectors.includes(name);
  }

  /** The editor's own features, or null where there are none; see `EditorHost.find`. */
  async host({
    timeout = 1000,
  }: {
    timeout?: number;
  } = {}): Promise<Host | null> {
    if (!this.#host) return null;
    return EditorHost.find(this.#host, timeout);
  }

  async #mcp(): Promise<Api.McpApi> {
    // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and an Error would add a message that toRuntimeError copies
    if (!this.#host) throw { code: "not_granted" };
    return this.#host.use("mcp");
  }

  async #db(): Promise<Api.DbApi> {
    // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and an Error would add a message that toRuntimeError copies
    if (!this.#host) throw { code: "not_granted" };
    return this.#host.use("db");
  }

  /** Calls a tool and returns its data; rejects with a `RuntimeError`. */
  call(
    server: string,
    tool: string,
    args: Record<string, unknown> | null = null,
    options?: Api.CallOptions,
  ): Promise<unknown> {
    return Requests.call(this.#mcp(), server, tool, args, options);
  }

  /** Watches a tool; see `Follow.tool`. The returned function stops the watch. */
  watch(
    server: string,
    tool: string,
    args: Record<string, unknown> | null,
    handlers: Shapes.WatchHandlers,
    options?: Api.WatchOptions,
  ): () => void {
    const call = { server, tool, args };
    return Follow.tool(this.#mcp(), call, handlers, this.#now, options);
  }

  /** Reads a stored document; `undefined` when it does not exist. */
  read<T = unknown>(path: string): Promise<T | undefined> {
    return Requests.read<T>(this.#db(), path);
  }

  /** Writes a stored document; rejects with a `RuntimeError`. */
  write(path: string, data: unknown): Promise<void> {
    return Requests.write(this.#db(), path, data);
  }

  /** Deletes a stored document; rejects with a `RuntimeError`. */
  remove(path: string): Promise<void> {
    return Requests.remove(this.#db(), path);
  }

  /** Follows a stored document; `onNext` gets `undefined` when it is gone. */
  subscribe<T = unknown>(
    path: string,
    onNext: (data: T | undefined) => void,
    onError?: (error: Api.RuntimeError) => void,
  ): () => void {
    return Follow.doc(this.#db(), path, onNext, onError);
  }

  /** A tool watched live, with a stored copy for devices that cannot reach it; see `Feed`. */
  feed<T>(
    options: Shapes.FeedOptions<T>,
    onState: (state: Shapes.FeedState<T>) => void,
  ): () => void {
    return Feed.start(this, this.#now, options, onState);
  }
}
