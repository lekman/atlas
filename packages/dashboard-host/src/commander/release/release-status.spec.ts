import { describe, expect, test } from "bun:test";
import { FakeClock } from "../tests/commander-fakes";
import type { ReleaseRun } from "../types";
import { ReleaseStatus } from "./release-status";

const RUN: ReleaseRun = { branch: "release/1", rows: [], drift: [] };

describe("ReleaseStatus", () => {
  test("keeps the report for 90 seconds, and calls that overlap share one run", async () => {
    const clock = new FakeClock();
    let runs = 0;
    const status = new ReleaseStatus(
      {
        run: async () => {
          runs++;
          await Bun.sleep(5);
          return RUN;
        },
      },
      clock,
    );
    const [first, second] = await Promise.all([
      status.report(),
      status.report(),
    ]);
    expect(runs).toBe(1);
    expect(second).toBe(first);
    await clock.sleep(89);
    await status.report();
    expect(runs).toBe(1);
    await clock.sleep(1);
    await status.report();
    expect(runs).toBe(2);
  });

  test("keeps no failure: the next call runs the check again", async () => {
    let runs = 0;
    const status = new ReleaseStatus(
      {
        run: async () => {
          runs++;
          if (runs === 1) throw new Error("No module named 'release_state'");
          return RUN;
        },
      },
      new FakeClock(),
    );
    await expect(status.report()).rejects.toThrow(
      "No module named 'release_state'",
    );
    expect((await status.report()).branch).toBe("release/1");
  });
});
