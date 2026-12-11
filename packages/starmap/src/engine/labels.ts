import type { Pose } from "../camera";
import type { View } from "../settings";
import { type Galaxy, STAR_RADIUS, type Vector } from "../types";
import { Vectors } from "../vectors";
import {
  LABEL_REACH,
  type LabelDraw,
  type PlanetDraw,
  type ShipDraw,
  type TaskDraw,
} from "./types";

/** The words under each kind of label: the world's noun, then the real term. */
const DETAIL: Readonly<Record<LabelDraw["kind"], string>> = {
  system: "system · client",
  planet: "planet · workstream",
  task: "asteroid · task",
  ship: "ship · agent",
};

/** The words under the operator's own company: a system, but not a client. */
const COMPANY = "system · company";

/** A star's label sits this far above its centre, 8 units clear of its sphere. */
const LABEL_LIFT = STAR_RADIUS + 8;

/**
 * The labels for one moment: every system, planet, task and ship, named
 * with the real term underneath. A ship that chose its name is labelled
 * with its agent's name, and its own underneath. A label fades out over the last quarter
 * of its reach from the camera, which is longer in the Chart view, and is
 * left out once it is gone.
 */
export class Labels {
  /** How visible a label is at `distance` with a given reach; 0 reach is always, null is never. */
  static fade(distance: number, reach: number | null): number {
    if (reach === null) return 0;
    if (!reach) return 1;
    return Math.min(1, Math.max(0, (reach - distance) / (reach * 0.25)));
  }

  /** Every label still visible from the camera. */
  static draw(
    galaxy: Galaxy,
    parts: { planets: PlanetDraw[]; tasks: TaskDraw[]; ships: ShipDraw[] },
    camera: Pose,
    view: View,
  ): LabelDraw[] {
    const label = (
      id: string,
      kind: LabelDraw["kind"],
      text: string,
      position: Vector,
    ): LabelDraw[] => {
      const opacity = Labels.fade(
        Vectors.distance(camera.position, position),
        LABEL_REACH[kind][view],
      );
      return opacity > 0.01
        ? [{ id, kind, text, detail: DETAIL[kind], position, opacity }]
        : [];
    };
    const names = new Map(
      [...galaxy.planets, ...galaxy.tasks].map((p) => [p.id, p]),
    );
    return [
      ...galaxy.systems.flatMap((s) =>
        label(s.id, "system", s.name, [
          s.position[0],
          s.position[1] + LABEL_LIFT,
          s.position[2],
        ]).map((l) => (s.company ? { ...l, detail: COMPANY } : l)),
      ),
      ...parts.planets.flatMap((p) => {
        const planet = galaxy.planets.find((g) => g.id === p.id);
        if (!planet) return [];
        const [x, y, z] = p.position;
        return label(p.id, "planet", planet.name, [
          x,
          y + planet.radius + 2.5,
          z,
        ]);
      }),
      ...parts.tasks.flatMap((t) => {
        // A loose rock has no task, so no name.
        const name = names.get(t.id)?.name;
        return name ? label(t.id, "task", name, t.position) : [];
      }),
      ...parts.ships.flatMap((s) =>
        label(s.id, "ship", s.agentName ?? s.name, s.position).map((l) =>
          s.agentName ? { ...l, detail: s.name } : l,
        ),
      ),
    ];
  }
}
