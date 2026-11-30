import { describe, expect, it } from "bun:test";

import { BeamLayout } from "./beam-layout";

describe("BeamLayout", () => {
  it("sits the window above the open list, or above the pill when it is collapsed", () => {
    expect(BeamLayout.windowBottom(true, 200)).toBe(224);
    expect(BeamLayout.windowBottom(false, 200)).toBe(52);
  });

  it("gives the list and the window one width", () => {
    expect(BeamLayout.WIDTH).toContain("460px");
  });
});
