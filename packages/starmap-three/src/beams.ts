import type { BeamDraw, Vector } from "@atlas/starmap";
import {
  type BufferGeometry,
  type CylinderGeometry,
  Group,
  type Mesh,
  type Points,
  type ShaderMaterial,
  type Sprite,
  Vector3,
} from "three";

import { LightRod } from "./beams/light-rod";
import { Packets } from "./beams/packets";
import { Colours } from "./colours";
import { Textures } from "./planets";
import type { ShipView } from "./ship-size";

/** A beam's radius in screen pixels, which `spread` keeps it at however far away it is. */
const RADIUS_PIXELS = 1.6;

interface Drawn {
  rod: Mesh<CylinderGeometry, ShaderMaterial>;
  packets: Points<BufferGeometry, ShaderMaterial>;
  pulse: Sprite;
}

/**
 * The beams: a tube of light from sender to receiver, a bright pulse that
 * crosses it when it is sent, and for a message, trains of packets that
 * stream along it for as long as it stays. All of it is faded as the
 * frame says. A message between ships is cyan; an event from an outside
 * system is the legend's violet.
 */
export class Beams {
  /** The group that holds every beam. */
  readonly group = new Group();
  private readonly pool: Drawn[] = [];

  /** `view` keeps a beam a few pixels wide; without one, beams take a fixed width. */
  constructor(private readonly view?: ShipView) {}

  /** Draws the frame's beams at `time` seconds, seen from `camera`, reusing those from earlier frames. */
  update(
    beams: readonly BeamDraw[],
    camera: Vector = [0, 0, 0],
    time = 0,
  ): void {
    while (this.pool.length < beams.length) {
      const drawn = {
        rod: LightRod.make(),
        packets: Packets.make(),
        pulse: Textures.glow(Colours.BEAM, 2.4, 1),
      };
      this.pool.push(drawn);
      this.group.add(drawn.rod, drawn.packets, drawn.pulse);
    }
    const eye = new Vector3(...camera);
    const spread = this.spread();
    this.pool.forEach((drawn, i) => {
      const beam = beams[i];
      drawn.rod.visible = drawn.pulse.visible = Boolean(beam);
      drawn.packets.visible = Boolean(beam?.stream);
      if (beam) Beams.draw(drawn, beam, eye, spread, time);
    });
  }

  /** How wide one unit of distance from the camera makes a beam, for RADIUS_PIXELS on screen. */
  private spread(): number {
    const camera = this.view?.camera;
    const height = this.view?.size.height;
    if (!camera || !height) return 0.003;
    const view = 2 * Math.tan(((camera.fov / 2) * Math.PI) / 180);
    return (view / height) * RADIUS_PIXELS;
  }

  private static draw(
    { rod, packets, pulse }: Drawn,
    beam: BeamDraw,
    eye: Vector3,
    spread: number,
    time: number,
  ): void {
    const from = new Vector3(...beam.from);
    const to = new Vector3(...beam.to);
    const colour = Colours.beam(beam.kind);
    const moment = beam.still ? 0 : time;
    LightRod.place(rod, from, to, spread);
    const light = rod.material.uniforms;
    light.uColour!.value.setHex(colour);
    light.uOpacity!.value = beam.opacity;
    light.uTime!.value = moment;
    const stream = packets.material.uniforms;
    stream.uFrom!.value.copy(from);
    stream.uTo!.value.copy(to);
    stream.uColour!.value.setHex(colour);
    stream.uStream!.value = beam.stream;
    stream.uTime!.value = moment;
    stream.uSpeed!.value = Packets.speed(from.distanceTo(to));
    pulse.material.color.setHex(colour);
    pulse.position.lerpVectors(from, to, beam.pulse);
    pulse.scale.setScalar(2.4 + eye.distanceTo(pulse.position) * 0.02);
    pulse.material.opacity = beam.pulseOpacity;
  }
}
