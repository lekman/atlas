/** A point or a direction in hull metres: x to starboard, y up, z toward the nose. */
export type Point = readonly [number, number, number];

/** A place to build a part: its origin, and unit axes for the part's right, its up (out of the hull) and its length. */
export interface Frame {
  o: Point;
  x: Point;
  y: Point;
  z: Point;
}

/**
 * Arithmetic on points as plain triples, for building hull fittings. A
 * fitting is built once, so these allocate freely; nothing here runs per
 * frame.
 */
export class Points {
  /** `a` plus `k` times `b`. */
  static add(a: Point, b: Point, k = 1): Point {
    return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  }

  /** The way from `b` to `a`. */
  static sub(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  /** The dot product. */
  static dot(a: Point, b: Point): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  /** The cross product, at right angles to both. */
  static cross(a: Point, b: Point): Point {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  /** `a` at length 1; a zero vector points up, so nothing is ever NaN. */
  static unit(a: Point): Point {
    const length = Math.hypot(a[0], a[1], a[2]);
    return length < 1e-9
      ? [0, 1, 0]
      : [a[0] / length, a[1] / length, a[2] / length];
  }

  /** The point `t` of the way from `a` to `b`. */
  static lerp(a: Point, b: Point, t: number): Point {
    return Points.add(a, Points.sub(b, a), t);
  }

  /** The hull's own frame: nothing moved or turned. */
  static readonly HULL: Frame = {
    o: [0, 0, 0],
    x: [1, 0, 0],
    y: [0, 1, 0],
    z: [0, 0, 1],
  };

  /** A frame at `origin` whose up is `outward` and whose length runs along `along`, as near as a right angle allows. */
  static frame(origin: Point, outward: Point, along: Point): Frame {
    const y = Points.unit(outward);
    const lean = Points.add(along, y, -Points.dot(along, y));
    const z = Points.unit(
      Math.hypot(...lean) < 1e-6 ? Points.cross(y, [y[1], y[2], y[0]]) : lean,
    );
    return { o: origin, x: Points.cross(y, z), y, z };
  }

  /** A point given in `frame`, in hull metres. */
  static place(frame: Frame, p: Point): Point {
    return Points.add(Points.turn(frame, p), frame.o);
  }

  /** A direction given in `frame`, in the hull's axes. */
  static turn(frame: Frame, v: Point): Point {
    const { x, y, z } = frame;
    return [
      x[0] * v[0] + y[0] * v[1] + z[0] * v[2],
      x[1] * v[0] + y[1] * v[1] + z[1] * v[2],
      x[2] * v[0] + y[2] * v[1] + z[2] * v[2],
    ];
  }
}
