import { SHIP_ORBIT, type Shot } from "../director";
import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { CHART, FOV, type Pose, type Stage } from "./types";

const ring = (
  target: Vector,
  angle: number,
  distance: number,
  lift: number,
): Vector => [
  target[0] + Math.cos(angle) * distance,
  target[1] + distance * lift,
  target[2] + Math.sin(angle) * distance,
];

/** The middle of all stars, how far apart the farthest two are, and how far the farthest is from the middle. */
const spread = (
  stars: readonly Vector[],
): { centre: Vector; width: number; reach: number } => {
  if (!stars.length) return { centre: [0, 0, 0], width: 0, reach: 0 };
  const sum = stars.reduce((a, b) => Vectors.add(a, b), [0, 0, 0] as Vector);
  const centre = Vectors.scale(sum, 1 / stars.length);
  const width = Math.max(
    0,
    ...stars.flatMap((a) => stars.map((b) => Vectors.distance(a, b))),
  );
  const reach = Math.max(0, ...stars.map((s) => Vectors.distance(s, centre)));
  return { centre, width, reach };
};

/**
 * Where the camera sits for a shot. A ship shot circles the ship slowly,
 * near enough to hold a rock it works; a beam shot looks across the beam
 * from the side; a planet, system or galaxy shot circles wider. `elapsed`
 * is seconds into the shot, and `phase` its starting angle.
 */
export class CameraRig {
  /** The pose for a 3D view shot, or null when its subject is gone. */
  static shot(
    shot: Shot,
    stage: Stage,
    elapsed: number,
    phase: number,
  ): Pose | null {
    const view = (position: Vector, target: Vector): Pose => ({
      position,
      target,
      fov: FOV.view,
    });
    if (shot.kind.startsWith("ship")) {
      const ship = stage.ship(shot.subject);
      if (!ship) return null;
      const target = ship.task
        ? Vectors.lerp(ship.position, ship.task, 0.6)
        : ship.position;
      const distance =
        SHIP_ORBIT[ship.transit ? "transit" : ship.task ? "working" : "alone"];
      return view(
        ring(target, phase + elapsed * SHIP_ORBIT.speed, distance, 0.36),
        target,
      );
    }
    if (shot.kind === "beam") {
      const [from, to] = shot.subject
        .split(">")
        .map((id) => stage.ship(id)?.position ?? null);
      if (!from || !to) return null;
      const middle = Vectors.lerp(from, to, 0.5);
      const d = Vectors.distance(from, to);
      const across = Vectors.subtract(to, from);
      const side: Vector =
        Math.hypot(across[0], across[2]) < 1e-6
          ? [1, 0, 0]
          : Vectors.scale(
              [-across[2], 0, across[0]],
              1 / Math.hypot(across[0], across[2]),
            );
      return view(
        Vectors.add(Vectors.add(middle, Vectors.scale(side, d * 0.8 + 14)), [
          0,
          d * 0.28 + 6,
          0,
        ]),
        middle,
      );
    }
    if (shot.kind === "planet") {
      const planet = stage.planet(shot.subject);
      if (!planet) return null;
      return view(
        ring(
          planet.position,
          phase + elapsed * 0.02,
          planet.radius * 4 + 46,
          0.4,
        ),
        planet.position,
      );
    }
    if (shot.kind === "system") {
      const star = stage.system(shot.subject);
      return star
        ? view(ring(star, phase + elapsed * 0.012, 660, 0.5), star)
        : null;
    }
    const { centre, width } = spread(stage.systems());
    return view(ring(centre, phase, Math.max(width * 0.85, 900), 0.47), centre);
  }

  /** The Chart view pose: a slow spin around the scope, 30 to 50 degrees above the plane, fitted to the screen. */
  static chart(
    stage: Stage,
    scope: string | null,
    elapsed: number,
    phase: number,
    aspect: number,
  ): Pose {
    const stars = scope ? [stage.system(scope) ?? [0, 0, 0]] : stage.systems();
    const { centre, reach } = spread(stars);
    const radius = CHART.radius + reach;
    // Fit a sphere around every star inside the narrower half of the view,
    // so no star clips whatever the angle or the aspect.
    const vertical = ((FOV.chart / 2) * Math.PI) / 180;
    const half = Math.min(vertical, Math.atan(Math.tan(vertical) * aspect));
    const elevation =
      ((CHART.elevation + CHART.swing * Math.sin(elapsed * 0.026)) * Math.PI) /
      180;
    const azimuth = phase + elapsed * CHART.spin;
    const distance = (radius / Math.sin(half)) * CHART.margin;
    const position: Vector = [
      centre[0] + Math.cos(elevation) * Math.cos(azimuth) * distance,
      centre[1] + Math.sin(elevation) * distance,
      centre[2] + Math.cos(elevation) * Math.sin(azimuth) * distance,
    ];
    return { position, target: centre, fov: FOV.chart };
  }

  /** A pose part way from one to another, `t` from 0 to 1 already eased. */
  static between(from: Pose, to: Pose, t: number): Pose {
    return {
      position: Vectors.lerp(from.position, to.position, t),
      target: Vectors.lerp(from.target, to.target, t),
      fov: from.fov + (to.fov - from.fov) * t,
    };
  }
}
