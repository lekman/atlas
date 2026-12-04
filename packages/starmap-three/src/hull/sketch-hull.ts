import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Metres to one model unit: the first sketch's ship, 2.925 units from nose
 * to bell, drawn as a 108-metre frigate, so the hull material's plating has
 * the size it has on Starfall's Ion Frigate.
 */
export const SKETCH_METRES = 108 / 2.925;

/** The sketch's hull radius in metres, half its length, which places the band. */
export const SKETCH_RADIUS = 54;

/** A part of the sketch, nose along +z, in model units. */
const part = (geometry: BufferGeometry, z: number): BufferGeometry =>
  geometry.rotateX(Math.PI / 2).translate(0, 0, z);

/**
 * The first sketch's ship as one geometry in metres for the hull material:
 * hull, nose, engine bell and two side pods, with the attributes the hull
 * shader reads from every vertex. Nothing on it is a window or a drive yet,
 * and its cavity shading is full, since the sketch has no crevices.
 */
export class SketchHull {
  /** The sketch in metres. */
  static geometry(): BufferGeometry {
    const parts = [
      part(new CylinderGeometry(0.24, 0.38, 2, 24), 0),
      part(new ConeGeometry(0.24, 0.55, 24), 1.27),
      part(new CylinderGeometry(0.28, 0.46, 0.4, 24), -1.18),
      new BoxGeometry(0.2, 0.2, 0.95).translate(-0.5, 0, -0.35),
      new BoxGeometry(0.2, 0.2, 0.95).translate(0.5, 0, -0.35),
    ].map((g) => g.toNonIndexed());
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    merged.scale(SKETCH_METRES, SKETCH_METRES, SKETCH_METRES);
    const count = merged.getAttribute("position").count;
    merged.setAttribute(
      "aMask",
      new Float32BufferAttribute(new Float32Array(count * 4), 4),
    );
    merged.setAttribute(
      "aAO",
      new Float32BufferAttribute(new Float32Array(count).fill(1), 1),
    );
    return merged;
  }
}
