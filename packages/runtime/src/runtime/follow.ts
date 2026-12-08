/** Tool watches and document subscriptions that start once the host answers. */
import { toRuntimeError } from "../errors";
import type {
  DbApi,
  DocSnapshot,
  McpApi,
  RuntimeError,
  ToolEvent,
  WatchOptions,
} from "../types";
import { ToolResults } from "./results";
import type { ToolCall, WatchHandlers } from "./types";

/** Starts a watch or a subscription on an API the host has yet to hand over. */
export class Follow {
  /**
   * Watches a tool once `mcp` resolves. `onData` gets each result's data
   * and the time it was read (the host's cache time when it answered from
   * cache, otherwise `now`). The returned function stops the watch,
   * including one that has not started yet.
   */
  static tool(
    mcp: Promise<McpApi>,
    call: ToolCall,
    handlers: WatchHandlers,
    now: () => Date,
    options?: WatchOptions,
  ): () => void {
    let stop: (() => void) | null = null;
    let stopped = false;
    const onEvent = (event: ToolEvent) => {
      if (stopped) return;
      if (event.type === "data") {
        const at = ToolResults.cachedAt(event.result) ?? now().getTime();
        handlers.onData(
          handlers.raw ? event.result : ToolResults.data(event.result),
          at,
        );
      } else handlers.onError?.(toRuntimeError(event.error));
    };
    mcp.then(
      (api) => {
        if (!stopped)
          stop = api.watchTool(
            call.server,
            call.tool,
            call.args,
            onEvent,
            options,
          );
      },
      (error: unknown) => {
        if (!stopped) handlers.onError?.(toRuntimeError(error));
      },
    );
    return () => {
      stopped = true;
      stop?.();
    };
  }

  /**
   * Follows a stored document once `db` resolves; `onNext` gets
   * `undefined` when it is gone. The returned function stops it, including
   * one that has not started yet.
   */
  static doc<T>(
    db: Promise<DbApi>,
    path: string,
    onNext: (data: T | undefined) => void,
    onError?: (error: RuntimeError) => void,
  ): () => void {
    let stop: (() => void) | null = null;
    let stopped = false;
    const next = (snapshot: DocSnapshot) => {
      if (!stopped)
        onNext(snapshot.exists ? (snapshot.data() as T) : undefined);
    };
    const fail = (error: unknown) => {
      if (!stopped) onError?.(toRuntimeError(error));
    };
    db.then((api) => {
      if (!stopped) stop = api.doc(path).onSnapshot(next, fail);
    }, fail);
    return () => {
      stopped = true;
      stop?.();
    };
  }
}
