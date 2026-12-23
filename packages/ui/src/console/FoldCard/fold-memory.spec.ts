import { describe, expect, test } from "bun:test";

import { FoldMemory } from "./fold-memory";

const KEY = "atlas.console.standupDetails";

const memory = () => {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
};

describe("FoldMemory", () => {
  test("is closed until the reader opens it, and remembers both choices", () => {
    const storage = memory();
    expect(FoldMemory.read(KEY, storage)).toBe(false);
    FoldMemory.write(KEY, true, storage);
    expect(FoldMemory.read(KEY, storage)).toBe(true);
    FoldMemory.write(KEY, false, storage);
    expect(FoldMemory.read(KEY, storage)).toBe(false);
  });

  test("stays closed and does not throw when storage is missing or blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(FoldMemory.read(KEY, blocked)).toBe(false);
    expect(() => FoldMemory.write(KEY, true, blocked)).not.toThrow();
    expect(FoldMemory.read(KEY, null)).toBe(false);
    expect(() => FoldMemory.write(KEY, true, null)).not.toThrow();
  });
});
