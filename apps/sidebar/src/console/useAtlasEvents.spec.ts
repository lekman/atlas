import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useAtlasEvents } from "./useAtlasEvents";

describe("useAtlasEvents", () => {
  it("has no events before the map is open and its starting sequence known", () => {
    const { runtime } = fakeRuntime();
    expect(probe(() => useAtlasEvents(runtime, false, 4))).toEqual([]);
    expect(probe(() => useAtlasEvents(runtime, true, null))).toEqual([]);
  });
});
