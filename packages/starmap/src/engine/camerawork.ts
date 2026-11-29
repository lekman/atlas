import { CameraRig, type Pose, type Stage } from "../camera";
import { PlanetDesigns } from "../designs";
import { Blend, type Shot } from "../director";
import type { StarMapSettings } from "../settings";
import { Vectors } from "../vectors";

/** A shot's starting angle, fixed by its subject so the same shot frames the same way. */
const phase = (subject: string) =>
  (PlanetDesigns.hash(subject) / 2 ** 32) * Math.PI * 2;

/**
 * Where the camera is at each moment: the Chart spin, a pinned ship, or the
 * director's shot, blended from the last pose whenever the shot changes.
 * Under reduced motion it jumps instead of blending, and holds still.
 */
export class Camerawork {
  private shown: {
    shot: Shot | null;
    since: number;
    from: Pose | null;
    blend: number;
  } = {
    shot: null,
    since: 0,
    from: null,
    blend: 0,
  };
  private last: Pose | null = null;

  /** The pose for `now`. `direct` asks the director for its shot, only when the view needs one. */
  pose(
    now: number,
    aspect: number,
    reducedMotion: boolean,
    stage: Stage,
    settings: StarMapSettings,
    direct: () => Shot | null,
  ): Pose {
    if (settings.view === "chart")
      return (this.last = CameraRig.chart(
        stage,
        settings.scope,
        reducedMotion ? 0 : now,
        0,
        aspect,
      ));
    const shot: Shot | null =
      settings.camera === "pinned" && settings.pinned
        ? { kind: "ship-working", subject: settings.pinned, systems: [] }
        : direct();
    if (
      shot?.subject !== this.shown.shot?.subject ||
      shot?.kind !== this.shown.shot?.kind
    ) {
      const next = shot
        ? CameraRig.shot(shot, stage, 0, phase(shot.subject))
        : null;
      const distance =
        this.last && next
          ? Vectors.distance(this.last.position, next.position)
          : 0;
      this.shown = {
        shot,
        since: now,
        from: this.last,
        blend: Blend.duration(distance),
      };
    }
    const elapsed = now - this.shown.since;
    const pose =
      (this.shown.shot &&
        CameraRig.shot(
          this.shown.shot,
          stage,
          reducedMotion ? 0 : elapsed,
          phase(this.shown.shot.subject),
        )) ??
      this.last ??
      CameraRig.chart(stage, settings.scope, 0, 0, aspect);
    this.last =
      this.shown.from && !reducedMotion
        ? CameraRig.between(
            this.shown.from,
            pose,
            Blend.ease(elapsed, this.shown.blend),
          )
        : pose;
    return this.last;
  }
}
