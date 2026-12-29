import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { isEmpty, readSeedFile, seedDataset } from "./store-seed";

describe("seeding", () => {
  test("seeds an empty database and refuses a second seed", () => {
    const database = openDatabase(":memory:");
    expect(isEmpty(database)).toBe(true);
    seedDataset(database, sampleDataset);
    expect(isEmpty(database)).toBe(false);
    expect(() => seedDataset(database, sampleDataset)).toThrow(
      "the database already holds records",
    );
  });

  test("a missing seed file is named in the error", async () => {
    await expect(readSeedFile("/nonexistent/seed.json")).rejects.toThrow(
      "no seed file at /nonexistent/seed.json",
    );
  });
});
