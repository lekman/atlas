import { describe, expect, test } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { isEmpty } from "../store";
import { SeedStartup } from "./seed";

describe("SeedStartup", () => {
  test("says so and writes nothing without a seed", async () => {
    const database = openDatabase(":memory:");
    const lines: string[] = [];
    await SeedStartup.run(
      readConfiguration({}),
      database,
      sampleDataset,
      (line) => lines.push(line),
    );
    expect(isEmpty(database)).toBe(true);
    expect(lines[0]).toContain("set ATLAS_SEED");
  });

  test("writes the invented dataset into an empty database, once", async () => {
    const database = openDatabase(":memory:");
    const lines: string[] = [];
    const configuration = readConfiguration({ ATLAS_SEED: "fixtures" });
    await SeedStartup.run(configuration, database, sampleDataset, (line) =>
      lines.push(line),
    );
    await SeedStartup.run(configuration, database, sampleDataset, (line) =>
      lines.push(line),
    );
    expect(isEmpty(database)).toBe(false);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith("seeded from fixtures:");
  });
});
