import type { AtlasEvent, Dataset } from "@atlas/core";

import type { Fleet, Happening } from "../fleet";
import type { Galaxy } from "../types";
import { CrewChanges } from "./crew-changes";
import type { RockLife } from "./rock-life";
import { Steady } from "./steady";

/** The running scene's parts a new reading changes in place. */
export interface Running {
  galaxy: Galaxy;
  fleet: Fleet;
  rocks: RockLife;
}

/**
 * A new reading applied to the running scene, so the map changes smoothly
 * instead of starting again: rocks come and go, ships fly to new work, and
 * titles change in place. It applies only while the systems and planets lay
 * out the same; otherwise the scene must start again.
 */
export class Renewal {
  /** The reading with only the items the map draws: every item not done. */
  static open(dataset: Dataset): Dataset {
    return {
      ...dataset,
      items: dataset.items.filter((item) => item.state !== "done"),
    };
  }

  /** Whether two galaxies have the same systems and planets, placed and drawn the same. */
  static sameShape(a: Galaxy, b: Galaxy): boolean {
    const shape = (g: Galaxy) => JSON.stringify([g.systems, g.planets, g.belt]);
    return shape(a) === shape(b);
  }

  /**
   * Applies a reading laid out as `next` at `now`, with its status changes,
   * and says what happened; or null, changing nothing, when the systems or
   * planets differ.
   */
  static apply(
    running: Running,
    next: Galaxy,
    dataset: Dataset,
    events: readonly AtlasEvent[],
    now: number,
  ): Happening[] | null {
    const { galaxy, fleet, rocks } = running;
    if (!Renewal.sameShape(galaxy, next)) return null;
    const onMap = new Set(next.tasks.map((t) => t.id));
    const from = Steady.places(fleet, now);
    Steady.pin(fleet, next.tasks);
    rocks.arrive(galaxy, next.tasks, now);
    const happened = CrewChanges.apply(
      fleet,
      dataset,
      events,
      onMap,
      now,
      from,
    );
    rocks.depart(galaxy, onMap, now);
    return happened;
  }
}
