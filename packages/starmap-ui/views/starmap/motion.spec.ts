import { describe, expect, it } from "bun:test";

import { Motion } from "./motion";

describe("Motion", () => {
  it("reads the reduced-motion setting, and says no where there is none", () => {
    const asking = (matches: boolean) => ({
      matchMedia: () => ({ matches }) as MediaQueryList,
    });
    expect(Motion.reduced(asking(true))).toBe(true);
    expect(Motion.reduced(asking(false))).toBe(false);
    expect(Motion.reduced(undefined)).toBe(false);
  });
});
