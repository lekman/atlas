/** The fake's `host`: the VS Code extension's editor features. */
import type { HostApi } from "../types";
import type { FakeHostOptions } from "./types";

/** A `host` that records each tab the page asks to open. */
export class FakeHost {
  /** The host for `options`, or `null` when the fake acts as the artifact, which has none. */
  static create(
    options: FakeHostOptions | undefined,
    opened: string[],
  ): HostApi | null {
    if (!options) return null;
    return {
      ...(options.mode ? { mode: { ...options.mode } } : {}),
      async openDetails(ref) {
        opened.push(ref);
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and this fake copies it
        if (options.refuse) throw { code: options.refuse };
        return null;
      },
    };
  }
}
