import {
  type BufferGeometry,
  InstancedMesh,
  type Material,
  type Object3D,
  type Texture,
} from "three";

/** Texture slots a material may fill. */
const SLOTS = [
  "map",
  "emissiveMap",
  "normalMap",
  "roughnessMap",
  "alphaMap",
] as const;

/**
 * Frees what three.js keeps on the GPU for objects the scene no longer
 * shows. Removing an object from the scene does not free its buffers and
 * textures. Anything marked `userData.shared` is used elsewhere and stays.
 */
export class Disposal {
  /** Frees every geometry, material and texture under `root` that is not shared. */
  static free(root: Object3D): void {
    root.traverse((object) => {
      const { geometry, material } = object as Object3D & {
        geometry?: BufferGeometry;
        material?: Material | Material[];
      };
      if (geometry && !geometry.userData.shared) geometry.dispose();
      // An instanced mesh also holds per-instance buffers of its own.
      if (object instanceof InstancedMesh) object.dispose();
      for (const m of Array.isArray(material)
        ? material
        : material
          ? [material]
          : [])
        Disposal.material(m);
    });
  }

  /** Frees a material and its textures, unless it is shared. */
  static material(material: Material): void {
    if (material.userData.shared) return;
    for (const slot of SLOTS) {
      const texture = (
        material as Material &
          Partial<Record<(typeof SLOTS)[number], Texture | null>>
      )[slot];
      if (texture && !texture.userData.shared) texture.dispose();
    }
    material.dispose();
  }
}
