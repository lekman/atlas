import { describe, expect, test } from "bun:test";

import { HaulDetails } from "./haul-details";

const memory = () => {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
};

describe("HaulDetails", () => {
  test("is closed until the reader opens it, and remembers both choices", () => {
    const storage = memory();
    expect(HaulDetails.read(storage)).toBe(false);
    HaulDetails.write(true, storage);
    expect(HaulDetails.read(storage)).toBe(true);
    HaulDetails.write(false, storage);
    expect(HaulDetails.read(storage)).toBe(false);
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
    expect(HaulDetails.read(blocked)).toBe(false);
    expect(() => HaulDetails.write(true, blocked)).not.toThrow();
    expect(HaulDetails.read(null)).toBe(false);
    expect(() => HaulDetails.write(true, null)).not.toThrow();
  });
});
