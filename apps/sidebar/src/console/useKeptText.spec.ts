import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { probe, withStorage } from "./tests/probe";
import { useKeptText } from "./useKeptText";

describe("useKeptText", () => {
  it("starts from the kept text, keeps each change, and forgets it for null", async () => {
    const kept = await withStorage(
      (kept) => {
        const [value, set] = probe(() => useKeptText(ConsoleStorage.AGENT));
        expect(value).toBe("field");
        set("ops-desk");
        expect(kept.get(ConsoleStorage.AGENT)).toBe("ops-desk");
        set(null);
      },
      { [ConsoleStorage.AGENT]: "field" },
    );
    expect(kept.has(ConsoleStorage.AGENT)).toBe(false);
  });

  it("starts with nothing where nothing is kept or storage is missing", () => {
    const [value] = probe(() => useKeptText(ConsoleStorage.TASK));
    expect(value).toBeNull();
  });
});
