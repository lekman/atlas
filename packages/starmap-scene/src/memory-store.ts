import type { StarMapSettings } from "@atlas/starmap";

import type { SettingsStore } from "./types";

/** A settings store that keeps them in memory only, for tests and for a browser that blocks storage. */
export class MemorySettingsStore implements SettingsStore {
  private kept: unknown;

  constructor(initial: unknown = null) {
    this.kept = initial;
  }

  load(): unknown {
    return this.kept;
  }

  save(settings: StarMapSettings): void {
    this.kept = structuredClone(settings);
  }
}
