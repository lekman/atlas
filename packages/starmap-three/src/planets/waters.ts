import type { PlanetColours } from "@atlas/starmap";

import { type Surface, SurfaceKit } from "./kit";
import { Noise } from "./noise";

/** The ice, sea and gas worlds. */
export class Waters {
  /** How each of the three paints a point, in the galaxy's colours. */
  static of({
    ramps,
    surface,
  }: PlanetColours): Record<"ice" | "ocean" | "gas-giant", Surface> {
    const { rgb, mix, clouds } = SurfaceKit.of(surface);
    return {
      ice(N, x, y, z) {
        const crack = Math.abs(N(x * 5 + 2, y * 5, z * 5, 4) - 0.5) < 0.012;
        return {
          c: crack
            ? rgb(surface.crack)
            : Noise.ramp(ramps.ice, N(x * 3, y * 3, z * 3)),
        };
      },
      ocean(N, x, y, z) {
        const n = N(x * 2, y * 2, z * 2);
        const c =
          n > 0.66
            ? Noise.ramp(ramps.isle, n)
            : mix(rgb(surface.oceanDeep), rgb(surface.oceanShallow), n / 0.66);
        return { c: clouds(N, [x, y, z], c, 0.9, 2.6) };
      },
      "gas-giant"(N, x, y, z) {
        const band = y * 6.5 + (N(x * 1.6, y * 1.6, z * 1.6, 4) - 0.5) * 2.4;
        const t =
          (0.5 + 0.5 * Math.sin(band * 2.3)) * 0.8 +
          N(x * 5, y * 9, z * 5, 3) * 0.2;
        return { c: Noise.ramp(ramps.gas, t) };
      },
    };
  }
}
