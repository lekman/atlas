import type { AtlasEvent, Dataset } from "@atlas/core";

import { Captions } from "../captions";
import { CameraDirector } from "../director";
import { Fleet, type Happening } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Narration } from "../narration";
import type { StarMapSettings } from "../settings";
import type { Galaxy } from "../types";
import { Camerawork } from "./camerawork";
import { Draw } from "./draw";
import { Labels } from "./labels";
import { Stages } from "./stage";
import { BEAM_LIFE, type SceneFrame } from "./types";

/**
 * The Star Map as one moving picture: Atlas events in, one frame per moment
 * out. It ties the fleet, the camera director, the captions and the camera
 * rig together. It never reads the clock; the view passes `now`, in
 * seconds already scaled by pace.
 */
export class StarMapEngine {
  /** The layout of systems, planets and tasks. */
  readonly galaxy: Galaxy;
  /** The ships. */
  readonly fleet: Fleet;
  private readonly director = new CameraDirector();
  private readonly captions = new Captions();
  private beams: Array<{ from: string; to: string; at: number }> = [];
  private readonly camerawork = new Camerawork();

  /** `companies` names clients that are the operator's own companies, by id. */
  constructor(
    dataset: Dataset,
    public settings: StarMapSettings,
    companies: readonly string[] = [],
  ) {
    this.galaxy = GalaxyLayout.build(dataset, settings.designs, companies);
    this.fleet = Fleet.fromDataset(dataset, this.galaxy);
  }

  /** Applies an Atlas event at `now`. */
  apply(event: AtlasEvent, now: number): Happening[] {
    const happened = this.fleet.apply(event, now);
    this.narrate(happened, now);
    return happened;
  }

  /** The frame for `now`, for a screen of the given aspect. */
  frame(now: number, aspect: number, reducedMotion: boolean): SceneFrame {
    this.narrate(this.fleet.step(now), now);
    this.beams = this.beams.filter((b) => now - b.at < BEAM_LIFE);
    const stage = Stages.stage(this.fleet, this.galaxy, now, reducedMotion);
    const ships = Draw.ships(this.fleet, this.galaxy, now, reducedMotion);
    const where = new Map(ships.map((s) => [s.id, s.position]));
    const cast = Stages.cast(this.fleet, this.galaxy);
    this.director.expire(now, cast, this.settings.scope);
    const camera = this.camerawork.pose(
      now,
      aspect,
      reducedMotion,
      stage,
      this.settings,
      () => this.director.update(now, cast, this.settings.scope),
    );
    const planets = Draw.planets(this.galaxy, now, reducedMotion);
    const tasks = Draw.tasks(this.galaxy, now, reducedMotion);
    const { view } = this.settings;
    return {
      time: now,
      view,
      reducedMotion,
      camera,
      ships,
      planets,
      tasks,
      labels: Labels.draw(this.galaxy, { planets, tasks, ships }, camera, view),
      beams: this.beams.flatMap((b) => {
        const from = where.get(b.from);
        const to = where.get(b.to);
        return from && to
          ? [
              {
                from,
                to,
                age: now - b.at,
                ...Draw.beam(now - b.at, reducedMotion),
              },
            ]
          : [];
      }),
      caption: this.captions.frame(now),
    };
  }

  /** Turns happenings into shots, captions and beams. */
  private narrate(happened: readonly Happening[], now: number): void {
    const nameOf = (id: string) => this.fleet.ships.get(id)?.name ?? id;
    for (const h of happened) {
      if (h.kind === "beam")
        this.beams.push({ from: h.from, to: h.to, at: now });
      const shot = Narration.shot(h);
      if (shot) this.director.ask(shot, now, this.settings.scope);
      const caption = Narration.caption(h, nameOf);
      if (caption) this.captions.announce(caption);
    }
  }
}
