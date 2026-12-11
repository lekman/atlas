import { describe, expect, test } from "bun:test";

import { ShipName } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { ShipNames } from "./ship-names";

const at = new Date("2026-03-12T09:05:00Z");

describe("ShipNames", () => {
  test("lays each chosen name over its agent, and changes nothing without one", () => {
    const database = openDatabase(":memory:");
    expect(ShipNames.overlay(database, sampleDataset)).toBe(sampleDataset);
    ShipNames.set(database, "invoices", "Payable On Sight", at);
    const agents = ShipNames.overlay(database, sampleDataset).agents;
    expect(
      agents.flatMap((a) => (ShipName.of(a) ? [[a.id, ShipName.of(a)]] : [])),
    ).toEqual([["invoices", "Payable On Sight"]]);
  });

  test("keeps a name for an agent that is not on the map", () => {
    const database = openDatabase(":memory:");
    ShipNames.set(database, "away", "Back In A Millennium", at);
    expect(ShipNames.overlay(database, sampleDataset).agents).toEqual(
      sampleDataset.agents,
    );
    expect(ShipNames.takenBy(database, "Back In A Millennium", "x")).toBe(
      "away",
    );
  });

  test("a name is taken whatever its case, but never by its own ship", () => {
    const database = openDatabase(":memory:");
    ShipNames.set(database, "invoices", "Payable On Sight", at);
    expect(ShipNames.takenBy(database, "payable on sight", "roll-call")).toBe(
      "invoices",
    );
    expect(
      ShipNames.takenBy(database, "Payable On Sight", "invoices"),
    ).toBeNull();
    ShipNames.set(database, "invoices", "Élan Vital", at);
    expect(ShipNames.takenBy(database, "ÉLAN VITAL", "roll-call")).toBe(
      "invoices",
    );
    ShipNames.set(database, "invoices", null);
    expect(
      ShipNames.takenBy(database, "Payable On Sight", "roll-call"),
    ).toBeNull();
  });
});
