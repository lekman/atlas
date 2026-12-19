// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * Turns a tile's height into a tangent-space normal map, as Starfall's hull
 * bake does (MIT, e01.ai): a central difference of the height, wrapped at
 * the tile's edges so the normal map tiles as cleanly as the plating. The
 * slope is clamped, since a plate's step down into a seam is a real break
 * that would otherwise point the normal sideways.
 */
export class NormalBake {
  /** The normal map for `height`, `size` texels square with heights in tile units, as RGBA bytes. */
  static run(height: Float32Array, size: number, most = 1.6): Uint8Array {
    const out = new Uint8Array(size * size * 4);
    const at = (x: number, y: number) =>
      height[((y + size) % size) * size + ((x + size) % size)]!;
    const span = 2 / size;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const clamp = (s: number) => Math.max(-most, Math.min(most, s));
        const dx = clamp((at(x + 1, y) - at(x - 1, y)) / span);
        const dy = clamp((at(x, y + 1) - at(x, y - 1)) / span);
        const length = Math.hypot(dx, dy, 1);
        const i = (y * size + x) * 4;
        out[i] = Math.round((-dx / length) * 127.5 + 127.5);
        out[i + 1] = Math.round((-dy / length) * 127.5 + 127.5);
        out[i + 2] = Math.round((1 / length) * 127.5 + 127.5);
        out[i + 3] = 255;
      }
    return out;
  }
}
