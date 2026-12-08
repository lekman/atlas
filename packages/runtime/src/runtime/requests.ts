/** Tool calls and stored-document requests that reject with a `RuntimeError`. */
import { toRuntimeError } from "../errors";
import type { CallOptions, DbApi, McpApi } from "../types";
import { ToolResults } from "./results";

/** One-off requests on an API the host has yet to hand over. */
export class Requests {
  /** Calls a tool and returns its data. */
  static async call(
    mcp: Promise<McpApi>,
    server: string,
    tool: string,
    args: Record<string, unknown> | null,
    options?: CallOptions,
  ): Promise<unknown> {
    try {
      const api = await mcp;
      return ToolResults.data(await api.callTool(server, tool, args, options));
    } catch (error) {
      throw toRuntimeError(error);
    }
  }

  /** Reads a stored document; `undefined` when it does not exist. */
  static async read<T>(
    db: Promise<DbApi>,
    path: string,
  ): Promise<T | undefined> {
    try {
      const snapshot = await (await db).doc(path).get();
      return snapshot.exists ? (snapshot.data() as T) : undefined;
    } catch (error) {
      throw toRuntimeError(error);
    }
  }

  /** Writes a stored document. */
  static async write(
    db: Promise<DbApi>,
    path: string,
    data: unknown,
  ): Promise<void> {
    try {
      await (await db).doc(path).set(data);
    } catch (error) {
      throw toRuntimeError(error);
    }
  }

  /** Deletes a stored document. */
  static async remove(db: Promise<DbApi>, path: string): Promise<void> {
    try {
      await (await db).doc(path).delete();
    } catch (error) {
      throw toRuntimeError(error);
    }
  }
}
