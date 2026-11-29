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
});
