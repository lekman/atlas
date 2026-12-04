import { describe, expect, it } from "bun:test";

import { Colours } from "../colours";
import { ColourMath } from "./colour-math";
import { NebulaPalette, type Stratum } from "./nebula-palette";

/** The console's status colours that carry a hue, as the view hands them in. */
const HUES = ["#5dffa0", "#59c8ff", "#ffb340", "#ff4f64"];
/** Every status colour, idle grey included. */
const STATUS = [...HUES, "#7d8aa3"];
/** The violet of an outside event's beam. */
const VIOLET = `#${Colours.OUTSIDE.toString(16)}`;
const strata = Object.keys(NebulaPalette.STRATA) as Stratum[];

describe("NebulaPalette", () => {
  it("keeps every stratum out of the status hue families and away from the outside events' violet", () => {
    for (const stratum of strata)
      expect({
        stratum,
        clashes: NebulaPalette.clashes(stratum, [...HUES, VIOLET]),
      }).toEqual({ stratum, clashes: [] });
  });

  it("would catch a stratum painted in a status hue", () => {
    expect(NebulaPalette.clashes("teal", ["#2f6b64"])).toEqual(["#2f6b64"]);
  });

  it("keeps the brightest sky so dark that every status ring has 3:1 contrast against it", () => {
    for (const status of STATUS)
      expect(NebulaPalette.worstContrast(status)).toBeGreaterThanOrEqual(3);
  });

  it("keeps the sky's ceiling far under the bloom threshold", () => {
    expect(NebulaPalette.TONE.ceiling).toBeLessThan(0.62 / 4);
    for (const stratum of strata)
      expect(
        ColourMath.luminance(NebulaPalette.brightestSky(stratum)),
      ).toBeLessThan(0.06);
  });
});
