/** The fake's MCP tools: each call answers from a handler and is recorded. */
import type { McpApi, ToolEvent, WatchOptions } from "../types";
import type { FakeCall, ToolHandler } from "./types";

/** MCP tools that answer from handlers, as the VS Code shim does. */
export class FakeMcp {
  /** Codes after which a watch stops calling, as in the VS Code shim. */
  static readonly STOP = new Set(["not_granted", "not_in_manifest"]);

  /** Tools that answer from `tools`, keyed `server/tool`, and push each call onto `calls`. */
  static create(tools: Map<string, ToolHandler>, calls: FakeCall[]): McpApi {
    const mcp: McpApi = {
      async callTool(server, tool, args = null) {
        calls.push({ server, tool, args: args ?? null });
        const handler = tools.get(`${server}/${tool}`);
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and this fake copies it
        if (!handler) throw { code: "not_in_manifest" };
        return handler(args ?? null);
      },
      watchTool(server, tool, args, onEvent, watch) {
        return FakeMcp.watch(
          () => mcp.callTool(server, tool, args),
          onEvent,
          watch,
        );
      },
    };
    return mcp;
  }

  /**
   * Calls `call` now, and again after each answer when `watch` sets an
   * interval. An error with a code in `STOP` ends the watch. Returns a stop
   * function.
   */
  static watch(
    call: () => Promise<unknown>,
    onEvent: (event: ToolEvent) => void,
    watch?: WatchOptions,
  ): () => void {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = (again: boolean) => {
      if (!stopped && again && watch?.refetchInterval) {
        timer = setTimeout(run, watch.refetchInterval);
      }
    };
    const run = () => {
      call().then(
        (result) => {
          if (stopped) return;
          onEvent({ type: "data", result } satisfies ToolEvent);
          schedule(true);
        },
        (error: unknown) => {
          if (stopped) return;
          onEvent({ type: "error", error });
          const code = (error as { code?: unknown } | null)?.code;
          schedule(!(typeof code === "string" && FakeMcp.STOP.has(code)));
        },
      );
    };
    run();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }
}
