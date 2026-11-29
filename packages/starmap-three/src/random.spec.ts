import { describe, expect, it } from "bun:test";

import { Seeded } from "./random";

describe("Seeded", () => {
  it("repeats for a seed and stays in range", () => {
    const a = new Seeded(7);
    const b = new Seeded(7);
    for (let i = 0; i < 100; i++) {
      const x = a.between(2, 5);
      expect(x).toBe(b.between(2, 5));
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThan(5);
    }
  });
});
