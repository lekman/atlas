import type { AtlasEvent, Dataset } from "@atlas/core";

import { Captions } from "../captions";
import type { CameraNudge } from "../camera";
import { CameraDirector } from "../director";
import { Fleet, type Happening } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Narration } from "../narration";
import { Renewal, RockLife } from "../renewal";
import type { StarMapSettings } from "../settings";
import type { Design, Galaxy } from "../types";
import { LiveBeams } from "./beams";
import { Camerawork } from "./camerawork";
import { Draw } from "./draw";
import { Labels } from "./labels";
import { Mining } from "./mining";
import { Stages } from "./stage";
import type { SceneFrame } from "./types";

/**
 * The Star Map as one moving picture: Atlas events in, one frame per moment
 * out, from the fleet, the director, the captions and the camera rig. It
 * never reads the clock; the view passes `now`, scaled by pace.
 */
export class StarMapEngine {
  /** The layout of systems, planets and tasks. */
  readonly galaxy: Galaxy;
  /** The ships. */
  readonly fleet: Fleet;
  private readonly director = new CameraDirector();
  private readonly captions = new Captions();
  private readonly beams = new LiveBeams(
    () => this.settings.messageBeamMinutes * 60,
  );
  private readonly camerawork = new Camerawork();
  private readonly rocks = new RockLife();
  /** The designs the galaxy was laid out with; the reader's settings may change later. */
  private readonly designs: Readonly<Record<string, Design>>;

  /** `companies` names clients that are the operator's own companies, by id. */
  constructor(
    dataset: Dataset,
    public settings: StarMapSettings,
    private readonly companies: readonly string[] = [],
  ) {
    this.designs = settings.designs;
    const open = Renewal.open(dataset);
    this.galaxy = GalaxyLayout.build(open, settings.designs, companies);
    this.fleet = Fleet.fromDataset(
      dataset,
      this.galaxy,
      settings.carrierAgents,
    );
  }

  /**
   * Applies a new reading in place at `now`, with its status changes: rocks
   * grow in or break up, ships fly to new work, titles change. Says false,
   * changing nothing, when the systems or planets differ and the scene must
   * start again.
   */
  update(
    dataset: Dataset,
    events: readonly AtlasEvent[],
    now: number,
  ): boolean {
    const open = Renewal.open(dataset);
    const next = GalaxyLayout.build(open, this.designs, this.companies);
    const running = {
      galaxy: this.galaxy,
      fleet: this.fleet,
      rocks: this.rocks,
    };
    const happened = Renewal.apply(running, next, open, events, now);
    if (happened) this.narrate(happened, now);
    return happened !== null;
  }

  /** Applies an Atlas event at `now`. */
  apply(event: AtlasEvent, now: number): Happening[] {
    const happened = this.fleet.apply(event, now);
    this.narrate(happened, now);
    return happened;
  }

  /** Turns, tilts or zooms the 3D view from the reader's mouse, fingers or wheel; see `Camerawork`. */
  nudge(delta: CameraNudge): void {
    this.camerawork.nudge(delta);
  }

  /** The frame for `now`, for a screen of the given aspect. */
  frame(now: number, aspect: number, reducedMotion: boolean): SceneFrame {
    this.narrate(this.fleet.step(now), now);
    const stage = Stages.stage(this.fleet, this.galaxy, now, reducedMotion);
    const ships = Draw.ships(this.fleet, this.galaxy, now, reducedMotion);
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
    const tasks = this.rocks.draw(this.galaxy, now, reducedMotion);
    tasks.push(...Mining.loose(ships));
    const named = {
      ...this.galaxy,
      tasks: [...this.galaxy.tasks, ...this.rocks.breaking(now, reducedMotion)],
    };
    const { view } = this.settings;
    return {
      time: now,
      view,
      reducedMotion,
      camera,
      ships,
      planets,
      tasks,
      labels: Labels.draw(named, { planets, tasks, ships }, camera, view),
      beams: this.beams.draw(
        now,
        {
          ships: new Map(ships.map((s) => [s.id, s.position])),
          tasks: new Map(tasks.map((t) => [t.id, t.position])),
          systems: new Map(this.galaxy.systems.map((s) => [s.id, s.position])),
          shipSystems: new Map(ships.map((s) => [s.id, s.systemId])),
        },
        reducedMotion,
      ),
      caption: this.captions.frame(now),
    };
  }

  /** Turns happenings into shots, captions and beams. An outside event asks for a beam only. */
  private narrate(happened: readonly Happening[], now: number): void {
    const nameOf = (id: string) => this.fleet.ships.get(id)?.name ?? id;
    const agentOf = (id: string) => this.fleet.ships.get(id)?.agentName ?? id;
    for (const h of happened) {
      this.beams.add(h, now, this.fleet);
      const shot = Narration.shot(h);
      if (shot) this.director.ask(shot, now, this.settings.scope);
      const caption = Narration.caption(h, nameOf, agentOf);
      if (caption) this.captions.announce(caption);
    }
  }
}
