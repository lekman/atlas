/** The pilot's level for an XP total, and where that level starts and ends. */
export interface PilotLevelRange {
  level: number;
  /** The XP at which this level started. */
  floor: number;
  /** The XP the next level needs. */
  ceiling: number;
}

/**
 * Levels grow a little steeper each time: level n starts at
 * round(100 × (n − 1)^1.5) XP, so level 2 needs 100, level 3 283 and
 * level 10 2700.
 */
export class PilotLevel {
  /** The XP at which level `level` starts. Level 1 starts at 0. */
  static start(level: number): number {
    return Math.round(100 * (level - 1) ** 1.5);
  }

  /** The level an XP total reaches. */
  static of(xp: number): PilotLevelRange {
    let level = 1;
    while (PilotLevel.start(level + 1) <= xp) level += 1;
    return {
      level,
      floor: PilotLevel.start(level),
      ceiling: PilotLevel.start(level + 1),
    };
  }
}
