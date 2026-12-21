/** The map's size in pixels. */
export interface StatsMap {
  width: number;
  height: number;
}

/** What else is open around the bottom right corner. */
export interface StatsRoom {
  /** The Controls panel is open at the top right, above the XP window. */
  controlsOpen: boolean;
  /** The Beams list or its window is open at the bottom left. */
  beamsOpen: boolean;
}

/** Where the XP window sits, and whether it shows at all. */
export interface StatsSpot {
  /** False when the window has no room clear of Beams, on a narrow map. */
  shown: boolean;
  /** Pixels from the map's bottom edge to the open window. */
  bottom: number;
  /** The most height the open window may take before it scrolls. */
  maxHeight: number;
}

/** The margin at the map's edge, in pixels. */
const EDGE = 12;
/** A collapsed panel's pill height, in pixels. */
const PILL_HEIGHT = 28;
/**
 * From this width, Beams keep the bottom right free: their list is at most
 * the map's width less 336 pixels, which leaves the 280-pixel window its
 * place with a gap each side.
 */
const WIDE = 656;
/** A map narrower or lower than this starts with the XP window collapsed. */
const SMALL = { width: 720, height: 520 };

/**
 * Places the XP window in the bottom right corner, where it stays clear
 * of the other panels.
 *
 * - On a wide map, Beams never reach this corner. The window sits on the
 *   bottom margin.
 * - On a narrow map, the window sits above the row of pills. While Beams
 *   are open, they cover the bottom, so the window does not show.
 * - Under an open Controls panel, which takes at most half the height,
 *   the window keeps to the lower half. Otherwise it may reach up to just
 *   below the row of pills at the top.
 *
 * The window scrolls past its height, so the details always fit.
 */
export class StatsPlace {
  /** The spot on a map of the given size, with what is open around it. */
  static spot(map: StatsMap, room: StatsRoom): StatsSpot {
    const wide = map.width >= WIDE;
    const bottom = wide ? EDGE : EDGE + PILL_HEIGHT + EDGE;
    const top = room.controlsOpen ? map.height / 2 : EDGE + PILL_HEIGHT + EDGE;
    return {
      shown: wide || !room.beamsOpen,
      bottom,
      maxHeight: Math.max(0, Math.floor(map.height - top - bottom)),
    };
  }

  /** Whether the map is small enough for the XP window to start collapsed, as on a phone. */
  static small(map: StatsMap): boolean {
    return map.width < SMALL.width || map.height < SMALL.height;
  }
}
