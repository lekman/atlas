// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/** A colour as red, green and blue from 0 to 255. */
export type Rgb = readonly [number, number, number];

/** Fractal noise at a point, from 0 to 1, with `octaves` layers. */
export type NoiseField = (
  x: number,
  y: number,
  z: number,
  octaves?: number,
) => number;

/** Seeded value noise and colour helpers for painting planet surfaces. */
export class Noise {
  /** A noise field for a seed: smooth value noise in layers, each twice as fine. */
  static field(seed: number): NoiseField {
    const hash = (x: number, y: number, z: number) => {
      let n =
        (Math.imul(x, 374761393) ^
          Math.imul(y, 668265263) ^
          Math.imul(z, 1440662683) ^
          seed) |
        0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const value = (x: number, y: number, z: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const zi = Math.floor(z);
      const u = ease(x - xi);
      const v = ease(y - yi);
      const w = ease(z - zi);
      const layer = (k: number) =>
        lerp(
          lerp(hash(xi, yi, k), hash(xi + 1, yi, k), u),
          lerp(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u),
          v,
        );
      return lerp(layer(zi), layer(zi + 1), w);
    };
    return (x, y, z, octaves = 5) => {
      let amplitude = 0.5;
      let frequency = 1;
      let sum = 0;
      let total = 0;
      for (let i = 0; i < octaves; i++) {
        sum +=
          amplitude *
          value(x * frequency + i * 17.1, y * frequency, z * frequency);
        total += amplitude;
        amplitude *= 0.5;
        frequency *= 2.03;
      }
      return sum / total;
    };
  }

  /** A 0xrrggbb colour as red, green and blue. */
  static rgb(colour: number): Rgb {
    return [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255];
  }

  /** Part way from one colour to another. */
  static mix(a: Rgb, b: Rgb, t: number): Rgb {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }

  /** The colour a ramp gives at `t`, between its stops. */
  static ramp(stops: ReadonlyArray<readonly [number, number]>, t: number): Rgb {
    const first = stops[0]!;
    if (t <= first[0]) return Noise.rgb(first[1]);
    for (let i = 1; i < stops.length; i++) {
      const [at, colour] = stops[i]!;
      const [before, previous] = stops[i - 1]!;
      if (t <= at)
        return Noise.mix(
          Noise.rgb(previous),
          Noise.rgb(colour),
          (t - before) / (at - before),
        );
    }
    return Noise.rgb(stops[stops.length - 1]![1]);
  }
}
