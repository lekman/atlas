import { describe, expect, it } from "bun:test";

import { railSections, sections } from "./sections";

describe("railSections", () => {
  it("puts the Map first, and offers only known sections", () => {
    expect(railSections[0]).toBe("map");
    for (const section of railSections) expect(sections).toContain(section);
  });
});
