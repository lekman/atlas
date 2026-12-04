import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { probe, withStorage } from "./tests/probe";
import { useScope } from "./useScope";

describe("useScope", () => {
  it("starts from the kept system with the sheet closed, and keeps a pick", async () => {
    const kept = await withStorage(
      () => {
        const scope = probe(() => useScope());
        expect(scope.scope).toBe("kestrel");
        expect(scope.picking).toBe(false);
        scope.pick("halcyon");
      },
      { [ConsoleStorage.SCOPE]: "kestrel" },
    );
    expect(kept.get(ConsoleStorage.SCOPE)).toBe("halcyon");
  });

  it("forgets the kept system when the pick is every system", async () => {
    const kept = await withStorage(() => probe(() => useScope()).pick(null), {
      [ConsoleStorage.SCOPE]: "kestrel",
    });
    expect(kept.has(ConsoleStorage.SCOPE)).toBe(false);
  });

  it("does not keep a narrowing made for the page only", async () => {
    const kept = await withStorage(() =>
      probe(() => useScope()).setScope("meridian"),
    );
    expect(kept.size).toBe(0);
  });
});
