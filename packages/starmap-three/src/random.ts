/** A small seeded random source, so the sky, the starfield and the belts look the same on every load. */
export class Seeded {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 1;
  }

  /** A seed from a piece of text, such as an id, the same on every load (FNV-1a). */
  static hash(text: string): number {
    let hash = 2_166_136_261;
    for (let i = 0; i < text.length; i++)
      hash = Math.imul(hash ^ text.charCodeAt(i), 16_777_619);
    return hash >>> 0;
  }

  /** The next number from 0 up to 1. */
  next(): number {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 2 ** 32;
  }

  /** A number from `low` up to `high`. */
  between(low: number, high: number): number {
    return low + (high - low) * this.next();
  }

  /** A number from a normal spread with mean 0 and standard deviation 1. */
  gauss(): number {
    const u = Math.max(this.next(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.next());
  }

  /** A direction of length 1, every direction as likely as any other. */
  direction(): [number, number, number] {
    const z = this.between(-1, 1);
    const angle = this.between(0, Math.PI * 2);
    const ring = Math.sqrt(1 - z * z);
    return [Math.cos(angle) * ring, z, Math.sin(angle) * ring];
  }
}
