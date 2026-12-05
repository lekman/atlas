import { describe, expect, it } from "bun:test";

import { probe } from "./tests/probe";
import { usePageVisible } from "./usePageVisible";

describe("usePageVisible", () => {
  it("counts a page with no document as visible", () => {
    expect(probe(() => usePageVisible())).toBe(true);
  });

  it("reads a hidden document as not visible", () => {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: { visibilityState: "hidden" },
    });
    try {
      expect(probe(() => usePageVisible())).toBe(false);
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
  });
});
