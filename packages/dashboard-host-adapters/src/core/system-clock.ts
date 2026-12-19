// biome-ignore-all lint/plugin/@lekman/biome-config/logic-takes-now: baseline in architecture.json
import type { Clock } from "@atlas/dashboard-host";

/** The machine's own clock. */
export class SystemClock implements Clock {
  /** The time now. */
  now(): Date {
    return new Date();
  }

  /** Waits this many seconds. */
  async sleep(seconds: number): Promise<void> {
    await Bun.sleep(seconds * 1000);
  }

  /** Seconds since the process started, which never go back. */
  monotonic(): number {
    return performance.now() / 1000;
  }
}
