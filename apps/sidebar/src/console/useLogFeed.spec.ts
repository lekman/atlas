import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useLogFeed } from "./useLogFeed";

describe("useLogFeed", () => {
  it("shows the days view, waiting for the log without a note", () => {
    const { runtime } = fakeRuntime();
    const log = probe(() => useLogFeed(runtime));
    expect(log.view).toBe("days");
    expect(log.items).toBeNull();
    expect(log.note).toBeNull();
  });
});
