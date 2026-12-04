import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useHerdrChanges } from "./useHerdrChanges";

describe("useHerdrChanges", () => {
  it("starts at zero, and asks the host nothing until the page is drawn", () => {
    const { runtime, fake } = fakeRuntime();
    const changes = probe(() => useHerdrChanges(runtime));
    expect(changes.tick).toBe(0);
    expect(() => changes.bump()).not.toThrow();
    expect(fake.calls).toEqual([]);
  });
});
