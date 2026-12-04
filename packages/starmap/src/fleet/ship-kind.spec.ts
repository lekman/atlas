import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { ShipKinds } from "./ship-kind";

const kindOf = (id: string) =>
  ShipKinds.of(
    sampleDataset.agents.find((a) => a.id === id)!,
    sampleDataset.accounts,
  );

describe("ShipKinds", () => {
  it("makes an agent marked as commander the commander, whatever it runs on", () => {
    expect(
      ShipKinds.of(
        { accountId: "launchd", commander: true },
        sampleDataset.accounts,
      ),
    ).toBe("commander");
  });

  it("makes a script or an n8n workflow a script", () => {
    expect(kindOf("tracker-sync")).toBe("script");
    expect(kindOf("roll-call")).toBe("script");
  });

  it("makes every Claude session an agent, and one with an unknown account too", () => {
    expect(kindOf("release")).toBe("agent");
    expect(ShipKinds.of({ accountId: "gone" }, [])).toBe("agent");
  });
});
