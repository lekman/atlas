import { describe, expect, it } from "bun:test";

import { ContextWords } from "./context-words";

describe("ContextWords", () => {
  it("measures a session against 200k", () => {
    expect(ContextWords.of(146_000)).toBe("146k of 200k");
    expect(ContextWords.of(0)).toBe("0k of 200k");
  });

  it("measures a larger session against 1M", () => {
    expect(ContextWords.of(420_000)).toBe("420k of 1M");
    expect(ContextWords.of(1_250_000)).toBe("1.3M of 1M");
  });

  it("says nothing when the agent has not reported its context", () => {
    expect(ContextWords.of(undefined)).toBeNull();
    expect(ContextWords.of(Number.NaN)).toBeNull();
  });
});
