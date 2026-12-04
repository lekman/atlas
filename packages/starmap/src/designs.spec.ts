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

  it("fixes a design by title, workstream id, or an agent's home planet, and leaves its siblings alone", () => {
    const workstreams = [
      { id: "w1", title: "Ledger", clientId: "c1" },
      { id: "w2", title: "Depot", clientId: "c1" },
      { id: "w3", title: "Harbour", clientId: "c2" },
    ];
    const crew = {
      agents: [
        { id: "a1", name: "Ledger keeper", groupId: "g1", workingOn: ["i1"] },
      ],
      groups: [{ id: "g1", clientId: "c1" }],
      items: [{ id: "i1", workstreamId: "w2" }],
    } as unknown as Parameters<typeof PlanetDesigns.forWorkstreams>[2];
    const designs = PlanetDesigns.forWorkstreams(
      workstreams,
      { "Ledger keeper": "ocean", w3: "belt-station" },
      crew,
    );
    expect(designs.get("Depot")).toBe("ocean");
    expect(designs.get("Harbour")).toBe("belt-station");
    expect(designs.get("Ledger")).not.toBe("ocean");
  });

  it("homes an agent with no task on its client's first planet", () => {
    const homes = PlanetDesigns.homes(
      [
        { id: "w1", clientId: "c1" },
        { id: "w2", clientId: "c1" },
      ],
      {
        agents: [{ id: "a", groupId: "g", workingOn: [] }],
        groups: [{ id: "g", clientId: "c1" }],
        items: [],
      } as unknown as Parameters<typeof PlanetDesigns.homes>[1],
    );
    expect(homes.get("a")).toBe("w1");
  });
});
