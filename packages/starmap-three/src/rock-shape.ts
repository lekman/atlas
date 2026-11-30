import { IcosahedronGeometry, Vector3 } from "three";

/** Lumpy rock shapes, as the first sketch made them. */
export class RockShape {
  /** An icosahedron pushed in and out by three waves, so no two seeds look alike. */
  static geometry(seed: number, detail: number): IcosahedronGeometry {
    const shape = new IcosahedronGeometry(1, detail);
    const position = shape.attributes.position!;
    const v = new Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      const k =
        1 +
        0.2 * Math.sin(v.x * 4.1 + seed) +
        0.17 * Math.sin(v.y * 5.3 + seed * 2.1) +
        0.14 * Math.sin(v.z * 3.7 + seed * 3.3);
      v.multiplyScalar(k);
      position.setXYZ(i, v.x, v.y, v.z);
    }
    shape.computeVertexNormals();
    return shape;
  }
}
