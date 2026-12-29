import { BufferAttribute, BufferGeometry } from "three";

import { FINISH, type Finish } from "../hull-kit";
import { type Frame, type Point, Points } from "./points";

/** How a fitting hides before it grows: `depth` under the skin; `fine` parts wait for the hull to come nearer; `lengthwise` ones sink back along their length, as a bell does into its housing. */
export interface Rise {
  depth: number;
  fine?: boolean;
  lengthwise?: boolean;
}

/**
 * Writes the triangles of a hull's fittings: the armour plates, turrets,
 * pipes and lights that only draw close up. Each vertex carries what the
 * hull shader reads (position, normal, finish, cavity light) and `aSink`:
 * the way down to a plane under the hull's skin, and in `w` when the part
 * starts to grow. The vertex shader moves a vertex that far while its ship
 * is small, so a fitting rises out of the hull as the ship nears, with no
 * jump. Normals, finish and light are packed in bytes. */
export class FittingMesh {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly mask: number[] = [];
  private readonly light: number[] = [];
  private readonly sink: number[] = [];
  private finish: readonly number[] = FINISH.plate;
  private ao = 1;
  private frame: Frame = Points.HULL;
  private plane = { axis: Points.HULL.y, floor: -1e9, start: 0 };

  /** The finish and cavity light of the triangles that follow. */
  paint(finish: Finish, ao = 1): this {
    this.finish = FINISH[finish];
    this.ao = ao;
    return this;
  }

  /** Sinks the triangles that follow along `axis` to the plane `floor` metres along it, in hull metres. */
  rise(axis: Point, floor: number, fine = false): this {
    this.plane = { axis, floor, start: fine ? 0.5 : 0 };
    return this;
  }

  /** Builds what `draw` adds in `frame`, where y is up out of the hull, sinking it `rise.depth` metres under the frame's origin. */
  at(frame: Frame, rise: Rise, draw: () => void): this {
    const [was, plane] = [this.frame, this.plane];
    this.frame = frame;
    const axis = rise.lengthwise ? frame.z : frame.y;
    this.rise(axis, Points.dot(frame.o, axis) - rise.depth, rise.fine);
    draw();
    this.frame = was;
    this.plane = plane;
    return this;
  }

  /** A flat triangle, anticlockwise seen from outside. */
  tri(a: Point, b: Point, c: Point): this {
    const [p, q, r] = [a, b, c].map((v) => Points.place(this.frame, v));
    const n = Points.unit(
      Points.cross(
        Points.sub(q as Point, p as Point),
        Points.sub(r as Point, p as Point),
      ),
    );
    for (const v of [p, q, r]) this.vertex(v as Point, n);
    return this;
  }

  /** A flat quad, its corners anticlockwise seen from outside. */
  quad(a: Point, b: Point, c: Point, d: Point): this {
    return this.tri(a, b, c).tri(a, c, d);
  }

  /** A quad with a normal of its own at each corner, for round parts. */
  round(corners: readonly Point[], normals: readonly Point[]): this {
    for (const i of [0, 1, 2, 0, 2, 3])
      this.vertex(
        Points.place(this.frame, corners[i] as Point),
        Points.unit(Points.turn(this.frame, normals[i] as Point)),
      );
    return this;
  }

  /** Builds what `draw` adds, and its mirror image to port, its faces still pointing out. */
  mirror(draw: () => void): this {
    const from = this.count;
    draw();
    for (let v = from, to = this.count; v < to; v += 3)
      for (const k of [0, 2, 1]) this.copy(v + k);
    return this;
  }

  /** How many triangles are written. */
  get triangles(): number {
    return this.count / 3;
  }

  /** The fittings as one geometry. */
  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    const packed = (values: number[], scale: number) =>
      values.map((v) => Math.round(Math.max(-1, Math.min(1, v)) * scale));
    const set = (name: string, attribute: BufferAttribute) =>
      geometry.setAttribute(name, attribute);
    set("position", new BufferAttribute(new Float32Array(this.position), 3));
    set(
      "normal",
      new BufferAttribute(new Int16Array(packed(this.normal, 32767)), 3, true),
    );
    set(
      "aMask",
      new BufferAttribute(new Int8Array(packed(this.mask, 127)), 4, true),
    );
    set(
      "aAO",
      new BufferAttribute(new Uint8Array(packed(this.light, 255)), 1, true),
    );
    set("aSink", new BufferAttribute(new Float32Array(this.sink), 4));
    return geometry;
  }

  private get count(): number {
    return this.position.length / 3;
  }

  private vertex(p: Point, n: Point): void {
    const { axis, floor, start } = this.plane;
    const down = Math.min(0, floor - Points.dot(p, axis));
    this.position.push(p[0], p[1], p[2]);
    this.normal.push(n[0], n[1], n[2]);
    this.mask.push(...this.finish);
    this.light.push(this.ao);
    this.sink.push(axis[0] * down, axis[1] * down, axis[2] * down, start);
  }

  /** Writes vertex `v` again, reflected across the hull's middle. */
  private copy(v: number): void {
    const flip = (from: number[], size: number) => {
      const at = v * size;
      from.push(-(from[at] as number), ...from.slice(at + 1, at + size));
    };
    flip(this.position, 3);
    flip(this.normal, 3);
    flip(this.sink, 4);
    this.mask.push(...this.mask.slice(v * 4, v * 4 + 4));
    this.light.push(this.light[v] as number);
  }
}
