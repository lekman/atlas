// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/** Where the glow's opacity falls, from the centre (0) to the edge (1), as the first sketch drew it. */
const STOPS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0.22, 0.55],
  [0.55, 0.12],
  [1, 0],
];

/**
 * A soft round glow, white at the centre and clear at the edge, smoothly
 * filtered so a glow stretched across the screen shows no steps or bands.
 */
export class GlowTexture {
  /** The opacity at `d`, from 0 at the centre to 1 at the edge, between the stops. */
  static alpha(d: number): number {
    if (d >= 1) return 0;
    for (let i = 1; i < STOPS.length; i++) {
      const [at, value] = STOPS[i]!;
      const [before, previous] = STOPS[i - 1]!;
      if (d <= at)
        return previous + (value - previous) * ((d - before) / (at - before));
    }
    return 0;
  }

  /** The one glow texture every glow shares. */
  static readonly texture: DataTexture = (() => {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const d =
          Math.hypot(i - size / 2 + 0.5, j - size / 2 + 0.5) / (size / 2);
        data.set(
          [255, 255, 255, Math.round(GlowTexture.alpha(d) * 255)],
          (j * size + i) * 4,
        );
      }
    const texture = new DataTexture(data, size, size);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    texture.userData.shared = true;
    return texture;
  })();
}
