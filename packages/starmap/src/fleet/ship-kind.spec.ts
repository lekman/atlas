// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { ShipKinds } from "./ship-kind";

const kindOf = (id: string, carriers: readonly string[] = []) =>
  ShipKinds.of(
    sampleDataset.agents.find((a) => a.id === id)!,
    sampleDataset.accounts,
    carriers,
  );

describe("ShipKinds", () => {
  it("makes an agent listed as a carrier the commander, whatever it runs on", () => {
    expect(kindOf("invoices", ["invoices"])).toBe("commander");
    expect(kindOf("tracker-sync", ["tracker-sync"])).toBe("commander");
  });

  it("makes a script or an n8n workflow a script", () => {
    expect(kindOf("tracker-sync")).toBe("script");
    expect(kindOf("roll-call")).toBe("script");
  });

  it("makes every Claude session an agent, and one with an unknown account too", () => {
    expect(kindOf("release")).toBe("agent");
    expect(kindOf("invoices", ["release"])).toBe("agent");
    expect(ShipKinds.of({ id: "x", accountId: "gone" }, [])).toBe("agent");
  });
});
