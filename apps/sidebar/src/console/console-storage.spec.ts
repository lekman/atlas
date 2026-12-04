import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";

const memory = () => {
  const kept = new Map<string, string>();
  return {
    kept,
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
};

const blocked = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("ConsoleStorage", () => {
  it("keeps a text, and forgets it for null", () => {
    const storage = memory();
    ConsoleStorage.keepText(ConsoleStorage.SCOPE, "kestrel", storage);
    expect(ConsoleStorage.readText(ConsoleStorage.SCOPE, storage)).toBe(
      "kestrel",
    );
    ConsoleStorage.keepText(ConsoleStorage.SCOPE, null, storage);
    expect(storage.kept.has(ConsoleStorage.SCOPE)).toBe(false);
    expect(ConsoleStorage.readText(ConsoleStorage.SCOPE, storage)).toBeNull();
  });

  it("keeps a switch as 1, and forgets it when off", () => {
    const storage = memory();
    ConsoleStorage.keepFlag(ConsoleStorage.HIDE_IDLE, true, storage);
    expect(storage.kept.get(ConsoleStorage.HIDE_IDLE)).toBe("1");
    expect(ConsoleStorage.readFlag(ConsoleStorage.HIDE_IDLE, storage)).toBe(
      true,
    );
    ConsoleStorage.keepFlag(ConsoleStorage.HIDE_IDLE, false, storage);
    expect(ConsoleStorage.readFlag(ConsoleStorage.HIDE_IDLE, storage)).toBe(
      false,
    );
  });

  it("reads nothing and keeps nothing when storage is blocked or missing", () => {
    expect(
      ConsoleStorage.readText(ConsoleStorage.TRIAGE_SAVED, blocked),
    ).toBeNull();
    expect(ConsoleStorage.readFlag(ConsoleStorage.CLOSED, blocked)).toBe(false);
    expect(() => ConsoleStorage.keepText("k", "v", blocked)).not.toThrow();
    expect(() => ConsoleStorage.keepFlag("k", true, blocked)).not.toThrow();
    expect(ConsoleStorage.readText("k", null)).toBeNull();
    expect(ConsoleStorage.readFlag("k")).toBe(false);
  });

  it("survives a page where even reading the browser's storage throws", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    try {
      expect(ConsoleStorage.readText(ConsoleStorage.SCOPE)).toBeNull();
      expect(() =>
        ConsoleStorage.keepFlag(ConsoleStorage.CLOSED, true),
      ).not.toThrow();
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });
});
