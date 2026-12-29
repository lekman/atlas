import { describe, expect, test } from "bun:test";

import * as store from "./store";

describe("store", () => {
  test("keeps every export callers import from this path", () => {
    for (const name of [
      "appendEvent",
      "EventRejected",
      "isEmpty",
      "listEvents",
      "listRecentEvents",
      "readDataset",
      "readSeedFile",
      "readSnapshot",
      "seedDataset",
    ])
      expect(name in store).toBe(true);
  });
});
