import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/** A thin bright circle on clear, smoothly filtered: the needs-you ring around a ship. */
export class RingTexture {
  /** The one ring texture every ship shares. */
  static readonly texture: DataTexture = (() => {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    const radius = size / 2 - 6;
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const d = Math.abs(
          Math.hypot(i - size / 2 + 0.5, j - size / 2 + 0.5) - radius,
        );
        const a = Math.max(0, 1 - Math.max(0, d - 1.5) / 1.5);
        data.set([255, 255, 255, Math.round(a * 255)], (j * size + i) * 4);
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
