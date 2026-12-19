// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { PlanetColours } from "@atlas/starmap";

import { type Surface, SurfaceKit } from "./kit";
import { Noise } from "./noise";
import { Waters } from "./waters";

export type { Surface, Texel } from "./kit";

/** The sphere designs; the ring habitat and belt station are built, not painted. */
export type SphereDesign =
  | "desert"
  | "dust"
  | "jungle"
  | "settled"
  | "ice"
  | "ocean"
  | "gas-giant";

/** The land worlds: dunes, red dust, canopy and a settled world. */
const lands = ({
  ramps,
  surface,
}: PlanetColours): Record<
  "desert" | "dust" | "jungle" | "settled",
  Surface
> => {
  const { rgb, mix, clouds, caps } = SurfaceKit.of(surface);
  return {
    desert(N, x, y, z) {
      const n = N(x * 2.2, y * 2.2, z * 2.2);
      const dunes =
        0.5 + 0.5 * Math.sin(y * 46 + N(x * 3, y * 3, z * 3, 3) * 14);
      let c = Noise.ramp(ramps.desert, n * 0.86 + dunes * 0.1);
      if (N(x * 1.3 + 5, y * 1.3, z * 1.3, 3) < 0.4)
        c = mix(c, rgb(surface.darkRock), 0.45);
      return {
        c,
        e: n > 0.5 && N(x * 16 + 3, y * 16, z * 16, 2) > 0.76 ? 0.8 : 0,
      };
    },
    dust(N, x, y, z) {
      let c = Noise.ramp(ramps.dust, N(x * 2.4, y * 2.4, z * 2.4));
      if (N(x * 1.1 + 3, y * 1.1, z * 1.1, 3) < 0.42)
        c = mix(c, rgb(surface.basalt), 0.5);
      return {
        c: caps(N, [x, y, z], c, 0.9),
        e:
          Math.abs(y) < 0.6 && N(x * 18 + 8, y * 18, z * 18, 2) > 0.79
            ? 0.7
            : 0,
      };
    },
    jungle(N, x, y, z) {
      const n = N(x * 2.6, y * 2.6, z * 2.6);
      const sea = mix(
        rgb(surface.jungleSeaDeep),
        rgb(surface.jungleSeaShallow),
        n / 0.46,
      );
      return {
        c: clouds(
          N,
          [x, y, z],
          n < 0.46 ? sea : Noise.ramp(ramps.jungle, n),
          0.75,
        ),
      };
    },
    settled(N, x, y, z) {
      const n = N(x * 2.1, y * 2.1, z * 2.1);
      const land = n >= 0.5;
      const ground = land
        ? Noise.ramp(ramps.settled, n)
        : mix(rgb(surface.seaDeep), rgb(surface.seaShallow), n / 0.5);
      const coast = land && n < 0.62 && Math.abs(y) < 0.8;
      const lit =
        coast &&
        N(x * 3 + 9, y * 3, z * 3, 3) > 0.5 &&
        N(x * 20, y * 20, z * 20, 2) > 0.6;
      return {
        c: clouds(N, [x, y, z], caps(N, [x, y, z], ground, 0.88), 0.8),
        e: lit ? 1 : 0,
      };
    },
  };
};

/** The painters for each sphere design. */
export class Surfaces {
  /**
   * How each sphere design paints a point on its unit sphere, as the first
   * sketch drew them: dune seas, red dust, canopy, a settled world with lit
   * coasts, pack ice, one sea with islands, and a banded giant, in the
   * colours the galaxy carries.
   */
  static of(colours: PlanetColours): Readonly<Record<SphereDesign, Surface>> {
    return { ...lands(colours), ...Waters.of(colours) };
  }
}
