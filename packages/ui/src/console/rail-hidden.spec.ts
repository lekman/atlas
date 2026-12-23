import { describe, expect, it } from "bun:test";

import { RailHidden } from "./rail-hidden";
import { railSections } from "./sections";

const store = (value: string | null) => {
  const kept = { value };
  return {
    getItem: () => kept.value,
    setItem: (_key: string, v: string) => {
      kept.value = v;
    },
  };
};

describe("RailHidden.settle", () => {
  it("keeps known sections once each, in the menu's order", () => {
    expect(RailHidden.settle(["log", "nowhere", "shields", "log"])).toEqual([
      "shields",
      "log",
    ]);
  });

  it("hides none when the list would hide every section, or is not a list", () => {
    expect(RailHidden.settle([...railSections])).toEqual([]);
    expect(RailHidden.settle("log")).toEqual([]);
  });
});

describe("RailHidden.set", () => {
  it("hides and shows a section", () => {
    const hidden = RailHidden.set([], "agents", false);
    expect(hidden).toEqual(["agents"]);
    expect(RailHidden.set(hidden, "agents", true)).toEqual([]);
  });

  it("keeps the last shown section shown", () => {
    const allButLog = railSections.filter((s) => s !== "log");
    expect(RailHidden.set(allButLog, "log", false)).toEqual(allButLog);
  });
});

describe("RailHidden.opening", () => {
  it("opens the remembered section unless it is hidden", () => {
    expect(RailHidden.opening("shields", ["map", "shields"])).toBe("shields");
    expect(RailHidden.opening("agents", ["map", "shields"])).toBe("map");
  });
});

describe("RailHidden.visible", () => {
  it("keeps the order and drops the hidden sections", () => {
    expect(RailHidden.visible(["log", "map", "shields"], ["map"])).toEqual([
      "log",
      "shields",
    ]);
  });
});

describe("RailHidden.remembered and remember", () => {
  it("keeps the hidden sections and reads them back", () => {
    const storage = store(null);
    RailHidden.remember(["shields"], storage);
    expect(RailHidden.remembered(storage)).toEqual(["shields"]);
  });

  it("hides none when storage is empty, blocked or holds bad JSON", () => {
    expect(RailHidden.remembered(null)).toEqual([]);
    expect(RailHidden.remembered(store("{bad"))).toEqual([]);
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(RailHidden.remembered(blocked)).toEqual([]);
  });

  it("does not throw when storage refuses the write", () => {
    const refusing = {
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(() => RailHidden.remember(["log"], refusing)).not.toThrow();
  });
});
