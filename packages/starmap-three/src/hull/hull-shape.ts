// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { BufferGeometry } from "three";

/** What a hull spec checks: its size, its triangles, and how much of it glows. */
export interface HullShape {
  length: number;
  width: number;
  height: number;
  triangles: number;
  /** Share of vertices that are windows or drives. */
  lit: number;
  /** Share of vertices on the right of the middle line, against the left. */
  balance: number;
}

/**
 * Measures a built hull, so the class specs can hold each one to the size
 * and outline Starfall gave it without drawing it.
 */
export class HullShapes {
  /** The shape of `geometry`, a hull in metres. */
  static of(geometry: BufferGeometry): HullShape {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const position = geometry.getAttribute("position");
    const mask = geometry.getAttribute("aMask");
    let lit = 0;
    let right = 0;
    for (let i = 0; i < position.count; i++) {
      if (mask.getY(i) > 0.04) lit++;
      if (position.getX(i) > 0.01) right++;
      else if (position.getX(i) < -0.01) right--;
    }
    return {
      length: box.max.z - box.min.z,
      width: box.max.x - box.min.x,
      height: box.max.y - box.min.y,
      triangles: position.count / 3,
      lit: lit / position.count,
      balance: right / position.count,
    };
  }
}
