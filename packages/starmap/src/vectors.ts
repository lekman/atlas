import type { Vector } from "./types";

/** Arithmetic on plain three-number vectors, so the rules need no graphics library. */
export class Vectors {
  /** a + b. */
  static add(a: Vector, b: Vector): Vector {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  /** a − b. */
  static subtract(a: Vector, b: Vector): Vector {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  /** a × k. */
  static scale(a: Vector, k: number): Vector {
    return [a[0] * k, a[1] * k, a[2] * k];
  }

  /** The dot product of a and b. */
  static dot(a: Vector, b: Vector): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  /** The length of a. */
  static length(a: Vector): number {
    return Math.sqrt(Vectors.dot(a, a));
  }

  /** The distance between a and b. */
  static distance(a: Vector, b: Vector): number {
    return Vectors.length(Vectors.subtract(a, b));
  }

  /** The point a fraction t of the way from a to b. */
  static lerp(a: Vector, b: Vector, t: number): Vector {
    return Vectors.add(a, Vectors.scale(Vectors.subtract(b, a), t));
  }

  /** How close the straight segment from a to b passes to the point p. */
  static closestApproach(a: Vector, b: Vector, p: Vector): number {
    const along = Vectors.subtract(b, a);
    const lengthSquared = Vectors.dot(along, along);
    if (lengthSquared === 0) return Vectors.distance(a, p);
    const t = Math.min(
      1,
      Math.max(0, Vectors.dot(Vectors.subtract(p, a), along) / lengthSquared),
    );
    return Vectors.distance(Vectors.lerp(a, b, t), p);
  }
}
