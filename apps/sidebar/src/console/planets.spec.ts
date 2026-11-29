import { describe, expect, it } from "bun:test";

import { PlanetChoices } from "./planets";

describe("PlanetChoices", () => {
  it("reads client planets by key and single planets by title", () => {
    expect(
      PlanetChoices.of({
        clients: [{ key: "halcyon", planet: "ocean" }, { key: "kestrel" }],
        planets: { Atlas: "ring-habitat" },
      }),
    ).toEqual({ halcyon: "ocean", Atlas: "ring-habitat" });
    expect(PlanetChoices.of({ clients: [] })).toEqual({});
  });
});
