import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { useStored } from "./useStored";

describe("useStored", () => {
  it("is undefined until the store answers", () => {
    const { runtime } = fakeRuntime({}, { "notes/a": { text: "kept" } });
    expect(
      probe(() => useStored(runtime, "notes/a", (v) => v)),
    ).toBeUndefined();
  });
});
