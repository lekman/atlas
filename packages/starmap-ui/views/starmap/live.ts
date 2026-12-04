import type { AtlasEvent, Dataset } from "@atlas/core";
import {
  DatasetChanges,
  type Design,
  type StarMapSettings,
  StarMapEngine,
} from "@atlas/starmap";

/** The running engine, the reading it was last given, the time it has reached, and what it was built with. */
export interface Live {
  engine: StarMapEngine;
  dataset: Dataset;
  now: number;
  /** The fixed designs, companies and carriers the engine was built with. */
  fixed: string;
}

/** What the engine is built from, beyond a reading of the data. */
export interface LiveInputs {
  settings: StarMapSettings;
  /** Designs the app fixes; the reader's own settings win over them. */
  designs: Readonly<Record<string, Design>>;
  companies: readonly string[];
  /** Agents the app draws as the carrier; the reader's own settings add to them. */
  carriers?: readonly string[];
}

/**
 * Keeps the engine in step with Atlas's data. A new reading with the same
 * agents, clients and workstreams changes the running engine in place:
 * statuses move ships, new tasks grow in, finished ones break up, and ships
 * fly to new work. One where agents come or go, clients or workstreams
 * change, or new fixed designs or companies, starts a new engine at the
 * same moment.
 */
export class LiveEngine {
  /** The engine for a new reading, and whether it is a new one whose galaxy must be drawn again. */
  static next(
    state: Live | null,
    dataset: Dataset,
    { settings, designs, companies, carriers = [] }: LiveInputs,
  ): { live: Live; rebuilt: boolean } {
    const merged = { ...designs, ...settings.designs };
    const carrierAgents = [
      ...new Set([...carriers, ...settings.carrierAgents]),
    ];
    const fixed = JSON.stringify([merged, companies, carrierAgents]);
    if (
      state?.fixed === fixed &&
      DatasetChanges.sameShape(state.dataset, dataset) &&
      state.engine.update(
        dataset,
        DatasetChanges.events(state.dataset, dataset),
        state.now,
      )
    )
      return { live: { ...state, dataset }, rebuilt: false };
    const engine = new StarMapEngine(
      dataset,
      { ...settings, designs: merged, carrierAgents },
      companies,
    );
    return {
      live: { engine, dataset, now: state?.now ?? 0, fixed },
      rebuilt: true,
    };
  }

  /**
   * Applies the events newer than `after` to the running engine, at its
   * moment, oldest first, and says the newest it applied. Before the engine
   * runs, nothing is applied and `after` holds.
   */
  static feed(
    live: Live | null,
    events: readonly { sequence: number; event: AtlasEvent }[],
    after: number,
  ): number {
    if (!live) return after;
    let newest = after;
    for (const { sequence, event } of events) {
      if (sequence <= newest) continue;
      live.engine.apply(event, live.now);
      newest = sequence;
    }
    return newest;
  }
}
