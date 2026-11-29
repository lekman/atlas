import type { BeamDraw } from "@atlas/starmap";
import {
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from "three";

import { Colours } from "./colours";

/**
 * The tight beams: a line between two ships and a bright pulse crossing
 * it, faded as the frame says.
 */
export class Beams {
  /** The group that holds every beam. */
  readonly group = new Group();
  private readonly pool: Array<{ line: Line; pulse: Mesh }> = [];

  /** Draws the frame's beams, reusing lines from earlier frames. */
  update(beams: readonly BeamDraw[]): void {
    while (this.pool.length < beams.length) {
      const line = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: Colours.BEAM, transparent: true }),
      );
      line.frustumCulled = false;
      const pulse = new Mesh(
        new SphereGeometry(0.9, 8, 6),
        new MeshBasicMaterial({ color: 0xffffff, transparent: true }),
      );
      this.pool.push({ line, pulse });
      this.group.add(line, pulse);
    }
    this.pool.forEach(({ line, pulse }, i) => {
      const beam = beams[i];
      line.visible = pulse.visible = Boolean(beam);
      if (!beam) return;
      const from = new Vector3(...beam.from);
      const to = new Vector3(...beam.to);
      line.geometry.setFromPoints([from, to]);
      (line.material as LineBasicMaterial).opacity = beam.opacity;
      pulse.position.lerpVectors(from, to, beam.pulse);
      (pulse.material as MeshBasicMaterial).opacity = beam.pulseOpacity;
    });
  }
}
