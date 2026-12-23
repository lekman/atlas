import { describe, expect, it } from "bun:test";

import { RailOrder } from "./rail-order";
import { railSections } from "./sections";

const store = (value: string | null) => {
  const kept: { value: string | null } = { value };
  return {
    kept,
    getItem: () => kept.value,
    setItem: (_key: string, v: string) => {
      kept.value = v;
    },
  };
};

describe("RailOrder.settle", () => {
  it("keeps a saved order of every section", () => {
    const saved = [...railSections].reverse();
    expect(RailOrder.settle(saved)).toEqual(saved);
  });

  it("drops unknown and repeated sections, and adds missing ones at the end", () => {
    expect(RailOrder.settle(["log", "nowhere", "log", "shields"])).toEqual([
      "log",
      "shields",
      ...railSections.filter((s) => s !== "log" && s !== "shields"),
    ]);
  });

  it("gives the menu's own order for anything that is not a list", () => {
    expect(RailOrder.settle(null)).toEqual([...railSections]);
    expect(RailOrder.settle({ map: 1 })).toEqual([...railSections]);
  });
});

describe("RailOrder.move", () => {
  it("moves a section one place up or down", () => {
    expect(RailOrder.move(["map", "shields", "log"], "shields", -1)).toEqual([
      "shields",
      "map",
      "log",
    ]);
    expect(RailOrder.move(["map", "shields", "log"], "shields", 1)).toEqual([
      "map",
      "log",
      "shields",
    ]);
  });

  it("leaves the order as it is at either end", () => {
    expect(RailOrder.move(["map", "log"], "map", -1)).toEqual(["map", "log"]);
    expect(RailOrder.move(["map", "log"], "log", 1)).toEqual(["map", "log"]);
  });
});

describe("RailOrder.isDefault", () => {
  it("is true only for the menu's own order", () => {
    expect(RailOrder.isDefault(railSections)).toBe(true);
    expect(RailOrder.isDefault(RailOrder.move(railSections, "log", -1))).toBe(
      false,
    );
  });
});

describe("RailOrder.remembered and remember", () => {
  it("keeps an order and reads it back", () => {
    const storage = store(null);
    const order = RailOrder.move(railSections, "agents", -1);
    RailOrder.remember(order, storage);
    expect(RailOrder.remembered(storage)).toEqual(order);
  });

  it("gives the menu's own order when storage is empty, unreadable or holds bad JSON", () => {
    expect(RailOrder.remembered(null)).toEqual([...railSections]);
    expect(RailOrder.remembered(store("{not json"))).toEqual([...railSections]);
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(RailOrder.remembered(blocked)).toEqual([...railSections]);
  });

  it("does not throw when storage refuses the write", () => {
    const refusing = {
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(() => RailOrder.remember(railSections, refusing)).not.toThrow();
  });
});
