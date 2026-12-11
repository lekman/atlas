import { describe, expect, it } from "bun:test";

import { ShipName } from "./ship-name";

describe("ShipName", () => {
  it("reads the name an agent chose, and null without one", () => {
    expect(ShipName.of({ id: "a", shipName: "Measure Twice" })).toBe(
      "Measure Twice",
    );
    expect(ShipName.of({ id: "a" })).toBeNull();
    expect(ShipName.of({ id: "a", shipName: "" })).toBeNull();
    expect(ShipName.of({ id: "a", shipName: 7 })).toBeNull();
  });
});
