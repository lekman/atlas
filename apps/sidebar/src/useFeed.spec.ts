import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { useFeed } from "./useFeed";

describe("useFeed", () => {
  it("has no data, no error and no live read before the runtime answers", () => {
    const { runtime } = fakeRuntime();
    expect(probe(() => useFeed(runtime, null, "Jira"))).toEqual({
      data: null,
      live: false,
      error: null,
      failure: null,
      liveAt: null,
      stored: null,
    });
  });
});
