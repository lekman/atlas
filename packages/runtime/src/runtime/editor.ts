/** The editor host's own features, read without making the page wait. */
import { readHost, type Host } from "../host";
import type { ClaudeRuntime } from "../types";

/** Finds the editor host behind a runtime. */
export class EditorHost {
  /**
   * The editor's own features, or null where there are none. The artifact
   * rejects `host` with `not_granted`, and a host that does not answer
   * within `timeout` milliseconds counts as none, so the page never waits
   * on it to draw.
   */
  static async find(
    runtime: ClaudeRuntime,
    timeout: number,
  ): Promise<Host | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeout);
    });
    try {
      const api = await Promise.race([runtime.use("host"), late]);
      return readHost(api);
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved as it was; the next commit logs a host that fails
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
