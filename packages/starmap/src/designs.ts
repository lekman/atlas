import type { Workstream } from "@atlas/core";

import { DESIGNS, type Design } from "./types";

/**
 * Which design each planet takes: picked by a hash of its name, so it is the
 * same on every load, with no design used twice until all nine are in use.
 * A planet can fix its design instead.
 */
export class PlanetDesigns {
  /** A 32-bit FNV-1a hash of a string. */
  static hash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** A design for each name, in the order given. */
  static assign(
    names: readonly string[],
    fixed: Readonly<Record<string, Design>> = {},
  ): Map<string, Design> {
    const chosen = new Map<string, Design>();
    let used = new Set<Design>();
    for (const name of names) {
      const own = fixed[name];
      if (own) {
        chosen.set(name, own);
        used.add(own);
        continue;
      }
      let free = DESIGNS.filter((d) => !used.has(d));
      if (!free.length) {
        used = new Set();
        free = [...DESIGNS];
      }
      const design = free[PlanetDesigns.hash(name) % free.length]!;
      chosen.set(name, design);
      used.add(design);
    }
    return chosen;
  }

  /**
   * A design for each workstream, by title. One is fixed by its title, its
   * id, or its client's id, so a deployment can give a whole client one
   * look; the rest are picked by `assign`.
   */
  static forWorkstreams(
    workstreams: readonly Pick<Workstream, "id" | "title" | "clientId">[],
    fixed: Readonly<Record<string, Design>> = {},
  ): Map<string, Design> {
    const byTitle: Record<string, Design> = {};
    for (const w of workstreams) {
      const design = fixed[w.title] ?? fixed[w.id] ?? fixed[w.clientId];
      if (design) byTitle[w.title] = design;
    }
    return PlanetDesigns.assign(
      workstreams.map((w) => w.title),
      byTitle,
    );
  }
}
