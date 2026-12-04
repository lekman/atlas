import type { DetailLevel } from "@atlas/starmap";

/** What the backdrop draws at one quality level. */
export interface BackdropTier {
  /** Stars drawn, from the start of the catalogue. */
  stars: number;
  /** Dust motes drawn; 0 draws none. */
  motes: number;
  /** Width in pixels of each face of the baked sky cube. */
  cube: number;
  /** Octaves of fine filament detail the runtime sky adds; 0 adds none. */
  detail: number;
}

const TABLE = {
  low: { stars: 4000, motes: 0, cube: 256, detail: 0 },
  medium: { stars: 12_000, motes: 2400, cube: 512, detail: 2 },
  high: { stars: 24_000, motes: 4800, cube: 768, detail: 3 },
} as const satisfies Record<string, BackdropTier>;

/**
 * The backdrop's cost at each of the map's Low, Medium and High settings.
 * Adapted from Starfall's quality tiers (MIT, e01.ai). Low keeps about
 * today's cost: the same 4,000 stars, no motes and a small cube with no
 * fine detail.
 */
export class BackdropTiers {
  /** Every tier by the setting's name. */
  static readonly TABLE = TABLE;

  /** The most stars and motes any tier draws, so one buffer serves every tier. */
  static readonly MOST = { stars: TABLE.high.stars, motes: TABLE.high.motes };

  /**
   * The tier for a detail level. The renderer is handed the level's costs
   * and not its name, so the planet texture width says which it is.
   */
  static for(level: DetailLevel): BackdropTier {
    if (level.textureWidth >= 1024) return TABLE.high;
    if (level.textureWidth >= 512) return TABLE.medium;
    return TABLE.low;
  }
}
