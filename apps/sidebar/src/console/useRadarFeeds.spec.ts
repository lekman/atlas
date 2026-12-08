import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useRadarFeeds } from "./useRadarFeeds";

describe("useRadarFeeds", () => {
  it("has no day, no error and no finance until the host answers", () => {
    const { runtime } = fakeRuntime();
    for (const open of [true, false]) {
      const feeds = probe(() => useRadarFeeds(runtime, open));
      expect(feeds.day).toBeNull();
      expect(feeds.dayError).toBeNull();
      expect(feeds.finance).toBeNull();
      expect(feeds.financeError).toBeNull();
      expect(feeds.financeRefreshing).toBe(open);
    }
  });
});
