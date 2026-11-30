import { describe, expect, it } from "bun:test";

import { Hues } from "./hues";
import { MARKS, STARS } from "./stars";

describe("STARS", () => {
  it("has kinds of star whose colours never read as a status", () => {
    expect(STARS.length).toBeGreaterThanOrEqual(3);
    for (const star of STARS)
      for (const colour of Object.values(star))
        expect(Hues.statusLike(colour)).toBeNull();
  });

  it("gives the legend a mark for messages, outside events and transit", () => {
    expect(Object.keys(MARKS).sort()).toEqual([
      "message",
      "outside",
      "transit",
    ]);
  });
});
