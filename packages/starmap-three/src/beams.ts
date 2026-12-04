import type { BeamDraw, Vector } from "@atlas/starmap";
import {
  AdditiveBlending,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  type Sprite,
  Vector3,
} from "three";

import { Colours } from "./colours";
import { Textures } from "./planets";

/**
 * The beams, as the first sketch drew them: a glowing line and a bright
 * pulse crossing it, the pulse kept a readable size however far the camera
 * is, both faded as the frame says. A message between ships is cyan; an
 * event from an outside system is the legend's violet.
 */
export class Beams {
  /** The group that holds every beam. */
  readonly group = new Group();
  private readonly pool: Array<{ line: Line; pulse: Sprite }> = [];

  /** Draws the frame's beams, seen from `camera`, reusing lines from earlier frames. */
  update(beams: readonly BeamDraw[], camera: Vector = [0, 0, 0]): void {
    while (this.pool.length < beams.length) {
      const line = new Line(
        new BufferGeometry(),
        new LineBasicMaterial({
          color: Colours.BEAM,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      line.frustumCulled = false;
      const pulse = Textures.glow(Colours.BEAM, 2.4, 1);
      this.pool.push({ line, pulse });
      this.group.add(line, pulse);
    }
    const eye = new Vector3(...camera);
    this.pool.forEach(({ line, pulse }, i) => {
      const beam = beams[i];
      line.visible = pulse.visible = Boolean(beam);
      if (!beam) return;
      const from = new Vector3(...beam.from);
      const to = new Vector3(...beam.to);
      line.geometry.setFromPoints([from, to]);
      const material = line.material as LineBasicMaterial;
      material.color.setHex(Colours.beam(beam.kind));
      pulse.material.color.setHex(Colours.beam(beam.kind));
      material.opacity = beam.opacity;
      pulse.position.lerpVectors(from, to, beam.pulse);
      pulse.scale.setScalar(2.4 + eye.distanceTo(pulse.position) * 0.02);
      pulse.material.opacity = beam.pulseOpacity;
    });
  }
}
