import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useMapFeed } from "./useMapFeed";

describe("useMapFeed", () => {
  it("has no map, no note and no systems until the host answers", () => {
    const { runtime } = fakeRuntime();
    for (const open of [true, false]) {
      const map = probe(() => useMapFeed(runtime, open));
      expect(map.dataset).toBeNull();
      expect(map.note).toBeNull();
      expect(map.systemOf("ashgrove")).toBeNull();
    }
  });
});
