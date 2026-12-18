import {
  type CameraNudge,
  CameraOffset,
  CameraRig,
  type Pose,
  type Stage,
} from "../camera";
import { PlanetDesigns } from "../designs";
import { Blend, type Shot } from "../director";
import type { StarMapSettings } from "../settings";
import { Vectors } from "../vectors";

/** A shot's starting angle, fixed by its subject so the same shot frames the same way. */
const phase = (subject: string) =>
  (PlanetDesigns.hash(subject) / 2 ** 32) * Math.PI * 2;

/** The name the reader's adjustment keeps while the view is held, so it lasts while the hold does. */
const HELD = "held";

/**
 * Where the camera is at each moment: the Chart spin, a pinned ship, or the
 * director's shot, blended from the last pose whenever the shot changes.
 * Under reduced motion it jumps instead of blending, and holds still. In
 * 3D view the reader's mouse, fingers and wheel turn, tilt and zoom the
 * shot around what it looks at; that adjustment lasts as long as the shot,
 * so a pinned ship keeps it and the director's next shot starts from its
 * own framing. With the camera "free", the reader has taken it over: the
 * view freezes where it is, the director is not asked for shots, and the
 * reader's adjustment turns, tilts and zooms around that frozen view until
 * the camera is "auto" or "pinned" again.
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
  /** The view frozen when the camera went free; null while it is not. */
  private held: Pose | null = null;
  /** The current shot's own pose, before the reader's adjustment; null in Chart view. */
  private base: Pose | null = null;
  private readonly offset = new CameraOffset();

  /** The reader's adjustment as it stands, for tests and stories. */
  get adjustment(): CameraNudge {
    return this.offset.state;
  }

  /** Adds a nudge from the reader's mouse, fingers or wheel to the current 3D shot; in Chart view it changes nothing. */
  nudge(delta: CameraNudge): void {
    if (this.base) this.offset.nudge(delta, this.base);
  }

  /** The pose for `now`. `direct` asks the director for its shot, only when the view needs one. */
  pose(
    now: number,
    aspect: number,
    reducedMotion: boolean,
    stage: Stage,
    settings: StarMapSettings,
    direct: () => Shot | null,
  ): Pose {
    if (settings.view === "chart") {
      this.base = null;
      return (this.last = CameraRig.chart(
        stage,
        settings.scope,
        reducedMotion ? 0 : now,
        0,
        aspect,
      ));
    }
    const free = settings.camera === "free";
    if (free && this.held) return this.hold(this.held);
    // Leaving the hold, the next shot blends in from the frozen view.
    if (this.held) this.shown.shot = this.held = null;
    const shot: Shot | null =
      settings.camera === "pinned" && settings.pinned
        ? { kind: "ship-working", subject: settings.pinned, systems: [] }
        : free && this.shown.shot
          ? this.shown.shot
          : direct();
    if (
      shot?.subject !== this.shown.shot?.subject ||
      shot?.kind !== this.shown.shot?.kind
    ) {
      const next = shot
        ? CameraRig.shot(shot, stage, 0, phase(shot.subject), aspect)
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
    const own = this.shown.shot;
    this.offset.follow(own ? `${own.kind}:${own.subject}` : null);
    this.base =
      own &&
      CameraRig.shot(
        own,
        stage,
        reducedMotion ? 0 : elapsed,
        phase(own.subject),
        aspect,
      );
    const pose =
      (this.base && this.offset.apply(this.base)) ??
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
    return free ? this.hold(this.last) : this.last;
  }

  /**
   * The frozen view `held`, with the reader's adjustment around it. The
   * first time, it freezes the pose shown now, which already holds any
   * adjustment, so the adjustment starts again from nothing.
   */
  private hold(held: Pose): Pose {
    if (this.held !== held) {
      this.held = held;
      this.offset.follow(HELD);
    }
    this.base = held;
    return (this.last = this.offset.apply(held));
  }
}
