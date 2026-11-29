import { describe, expect, it } from "bun:test";

import { PlanetDesigns } from "./designs";
import { DESIGNS } from "./types";

describe("PlanetDesigns", () => {
  it("hashes the same name the same way", () => {
    expect(PlanetDesigns.hash("Billing")).toBe(PlanetDesigns.hash("Billing"));
    expect(PlanetDesigns.hash("Billing")).not.toBe(
      PlanetDesigns.hash("Payroll"),
    );
  });

  it("is stable across loads", () => {
    const names = ["Billing", "Portal", "Depot"];
    expect([...PlanetDesigns.assign(names)]).toEqual([
      ...PlanetDesigns.assign(names),
    ]);
  });

  it("repeats no design until all nine are in use", () => {
    const names = Array.from({ length: 12 }, (_, i) => `Workstream ${i}`);
    const chosen = [...PlanetDesigns.assign(names).values()];
    expect(new Set(chosen.slice(0, 9)).size).toBe(DESIGNS.length);
  });

  it("keeps a fixed design and counts it as used", () => {
    const chosen = PlanetDesigns.assign(
      ["Fixed", ...DESIGNS.slice(1).map((d) => `Other ${d}`)],
      { Fixed: "desert" },
    );
    expect(chosen.get("Fixed")).toBe("desert");
    expect([...chosen.values()].filter((d) => d === "desert")).toHaveLength(1);
  });

  it("fixes a design by title, workstream id or client id, the title first", () => {
    const workstreams = [
      { id: "w1", title: "Ledger", clientId: "c1" },
      { id: "w2", title: "Depot", clientId: "c1" },
      { id: "w3", title: "Harbour", clientId: "c2" },
    ];
    const designs = PlanetDesigns.forWorkstreams(workstreams, {
      c1: "ocean",
      Ledger: "ring-habitat",
      w3: "belt-station",
    });
    expect(Object.fromEntries(designs)).toEqual({
      Ledger: "ring-habitat",
      Depot: "ocean",
      Harbour: "belt-station",
    });
  });
});
