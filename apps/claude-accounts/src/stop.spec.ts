import { describe, expect, test } from "bun:test";

import { Stop } from "./stop";

describe("Stop", () => {
  test("is an Error that keeps its message and cause", () => {
    const cause = new Error("underneath");
    const stop = new Stop("Fix it, then run again.", { cause });
    expect(stop).toBeInstanceOf(Error);
    expect(stop).toBeInstanceOf(Stop);
    expect(stop.message).toBe("Fix it, then run again.");
    expect(stop.cause).toBe(cause);
  });

  test("tells an expected failure from any other error", () => {
    expect(new Error("other")).not.toBeInstanceOf(Stop);
  });
});
