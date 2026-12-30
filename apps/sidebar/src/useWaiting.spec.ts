import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { useWaiting } from "./useWaiting";

describe("useWaiting", () => {
  it("has nothing to show and no error before the server answers", () => {
    const { runtime } = fakeRuntime();
    const feed = probe(() => useWaiting(runtime));
    expect(feed.data).toBeNull();
    expect(feed.error).toBeNull();
  });
});
