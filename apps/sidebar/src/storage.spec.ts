import { describe, expect, it } from "bun:test";

import { withStorage } from "./console/tests/probe";
import { load, loadSet, save, saveSet } from "./storage";

describe("storage", () => {
  it("gives back a kept text that is valid, and null for one that is not", async () => {
    await withStorage(
      () => {
        expect(load("db.view", (v) => v === "list")).toBe("list");
        expect(load("db.view", (v) => v === "grid")).toBeNull();
        expect(load("db.band", () => true)).toBeNull();
      },
      { "db.view": "list" },
    );
  });

  it("keeps a text and a set as a JSON list", async () => {
    const kept = await withStorage(() => {
      save("db.view", "list");
      saveSet("db.collapsed", new Set(["halcyon", "q:now"]));
    });
    expect(kept.get("db.view")).toBe("list");
    expect(kept.get("db.collapsed")).toBe('["halcyon","q:now"]');
  });

  it("reads a set, the fallback when none is kept, and only its texts", async () => {
    await withStorage(
      () => {
        expect([...loadSet("db.collapsed")]).toEqual(["halcyon", "q:now"]);
        expect([...loadSet("db.gCollapsed", ["lb:bug"])]).toEqual(["lb:bug"]);
        expect([...loadSet("db.jCollapsed")]).toEqual(["cat:done"]);
      },
      {
        "db.collapsed": '["halcyon","q:now"]',
        "db.jCollapsed": '["cat:done", 3]',
      },
    );
  });

  it("reads nothing and keeps nothing when storage is refused", () => {
    expect(load("db.view", () => true)).toBeNull();
    expect(() => save("db.view", "list")).not.toThrow();
    expect([...loadSet("db.collapsed", ["halcyon"])]).toEqual(["halcyon"]);
  });
});
