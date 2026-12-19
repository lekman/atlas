// biome-ignore-all lint/plugin/@lekman/biome-config/logic-takes-now: baseline in architecture.json
import { expect } from "bun:test";

/**
 * Runs `work` on an adversarial input and fails when it takes longer than
 * `limit` milliseconds. A regular expression that backtracks takes seconds
 * on these inputs; a single pass takes about a millisecond.
 */
export class Fast {
  /** What `work` returned, after checking it took at most `limit` milliseconds. */
  static run<T>(work: () => T, limit = 200): T {
    const start = performance.now();
    const result = work();
    expect(performance.now() - start).toBeLessThan(limit);
    return result;
  }

  /** `part` repeated until the text holds `count` of it: the long run an end-anchored pattern retries from. */
  static repeat(part: string, count = 50_000): string {
    return part.repeat(count);
  }
}
