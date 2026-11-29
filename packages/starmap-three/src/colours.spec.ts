import { describe, expect, it } from "bun:test";

import { Colours } from "./colours";

describe("Colours", () => {
  it("gives every design a surface colour", () => {
    for (const design of [
      "desert",
      "dust",
      "jungle",
      "settled",
      "ice",
      "ocean",
      "gas-giant",
      "ring-habitat",
      "belt-station",
    ] as const)
      expect(Colours.surface(design)).toBeGreaterThan(0);
  });

  it("reads a CSS colour, and falls back to grey", () => {
    expect(Colours.parse("#5dffa0")).toBe(0x5dffa0);
    expect(Colours.parse("green")).toBe(0x7d8aa3);
  });
});
