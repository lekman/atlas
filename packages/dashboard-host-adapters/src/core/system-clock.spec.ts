import { describe, expect, test } from "bun:test";
import { SystemClock } from "./system-clock";

describe("SystemClock", () => {
  test("tells the time and waits", async () => {
    const clock = new SystemClock();
    const before = clock.monotonic();
    await clock.sleep(0.01);
    expect(clock.monotonic() - before).toBeGreaterThanOrEqual(0.009);
    expect(Math.abs(clock.now().getTime() - Date.now())).toBeLessThan(1000);
  });
});
