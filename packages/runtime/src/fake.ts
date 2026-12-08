/**
 * A stand-in for `window.claude` with the same behaviour as the VS Code
 * shim: tools answer from handlers, the store keeps documents in memory and
 * tells every listener about each write. Stories and tests use it, and it
 * can be installed on a window for the built page.
 */
import { FakeHost } from "./fake/host";
import { FakeMcp } from "./fake/mcp";
import { FakeStore } from "./fake/store";
import type { FakeRuntime, FakeRuntimeOptions } from "./fake/types";
import type { ClaudeRuntime } from "./types";

export type {
  FakeHostOptions,
  FakeRuntime,
  FakeRuntimeOptions,
  ToolHandler,
} from "./fake/types";

/** Builds the fake runtime from its tools, store and host. */
export class FakeRuntimes {
  /** A fake runtime with the given tools, documents and host. */
  static create(options: FakeRuntimeOptions = {}): FakeRuntime {
    const tools = new Map(Object.entries(options.tools ?? {}));
    const docs = new Map<string, unknown>(
      Object.entries(options.docs ?? {}).map(([k, v]) => [
        k,
        FakeStore.copy(v),
      ]),
    );
    const calls: FakeRuntime["calls"] = [];
    const opened: string[] = [];
    const mcp = FakeMcp.create(tools, calls);
    const db = FakeStore.create(docs);
    const host = FakeHost.create(options.host, opened);

    const use = ((name: string) =>
      name === "mcp"
        ? Promise.resolve(mcp)
        : name === "db"
          ? Promise.resolve(db)
          : name === "host" && host
            ? Promise.resolve(host)
            : // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and this fake copies it
              Promise.reject({ code: "not_granted" })) as ClaudeRuntime["use"];

    return {
      use,
      calls,
      docs,
      opened,
      setTool(server, tool, handler) {
        tools.set(`${server}/${tool}`, handler);
      },
    };
  }
}

/** A fake runtime with the given tools, documents and host. Same as `FakeRuntimes.create`. */
export const createFakeRuntime = FakeRuntimes.create;
