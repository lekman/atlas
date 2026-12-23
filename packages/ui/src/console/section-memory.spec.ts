import { describe, expect, it } from "bun:test";

import { SectionMemory } from "./section-memory";

const memory = () => {
  const kept = new Map<string, string>();
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  };
};

describe("SectionMemory", () => {
  it("opens the section the reader left open", () => {
    const storage = memory();
    SectionMemory.write("shields", storage);
    expect(SectionMemory.read(storage)).toBe("shields");
  });

  it("opens Missions when nothing is kept, the value is unknown, or storage is blocked", () => {
    expect(SectionMemory.read(memory())).toBe("missions");
    const odd = memory();
    odd.setItem("atlas.console.section", "nowhere");
    expect(SectionMemory.read(odd)).toBe("missions");
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(SectionMemory.read(blocked)).toBe("missions");
    expect(() => SectionMemory.write("log", blocked)).not.toThrow();
    expect(SectionMemory.read(undefined)).toBe("missions");
    expect(SectionMemory.read(null)).toBe("missions");
  });

  it("opens Missions when even reading the browser's storage throws, as on an opaque origin", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    try {
      expect(SectionMemory.read()).toBe("missions");
      expect(() => SectionMemory.write("shields")).not.toThrow();
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });
});
