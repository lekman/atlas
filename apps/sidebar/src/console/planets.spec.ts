import { describe, expect, it } from "bun:test";

import { PlanetChoices } from "./planets";

describe("PlanetChoices", () => {
  it("reads fixed designs by agent name or planet title", () => {
    expect(
      PlanetChoices.of({
        clients: [],
        planets: { "Main session": "ring-habitat" },
      }),
    ).toEqual({ "Main session": "ring-habitat" });
    expect(PlanetChoices.of({ clients: [] })).toEqual({});
  });

  it("lists the clients marked as the operator's own companies", () => {
    expect(
      PlanetChoices.companies({
        clients: [{ key: "home", company: true }, { key: "halcyon" }],
      }),
    ).toEqual(["home"]);
  });

  it("lists the agents the config draws as the carrier, and none when it names none", () => {
    expect(
      PlanetChoices.carriers({ clients: [], carrierAgents: ["lead"] }),
    ).toEqual(["lead"]);
    expect(PlanetChoices.carriers({ clients: [] })).toEqual([]);
  });
});
