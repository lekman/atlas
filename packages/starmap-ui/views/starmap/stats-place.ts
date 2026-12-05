/** The map's size in pixels. */
export interface StatsMap {
  width: number;
  height: number;
}

/** Where the stats cards sit: pixels from the top of the map, and the most height they may take before they scroll. */
export interface StatsSpot {
  top: number;
  maxHeight: number;
}

/** The margin at the map's edge, in pixels. */
const EDGE = 12;
/** A collapsed panel's pill: the widest it may be, and its height, in pixels. */
const PILL_WIDTH = 140;
const PILL_HEIGHT = 28;
/** The widest the cards are, in pixels. */
const CARD_WIDTH = 280;
/** Narrower than this, the cards would touch the top corners' pills. */
const NARROW = EDGE + PILL_WIDTH + EDGE + CARD_WIDTH + EDGE + PILL_WIDTH + EDGE;

/**
 * Places the stats cards at the top centre of the map. The spot depends
 * only on the map's size, never on the panels, so opening or closing a
 * panel never moves the cards: the panels open around them, and on a map
 * too narrow for both, a panel draws over the cards. On a narrow map the
 * cards start below the row of pills, so a collapsed panel's pill never
 * covers them. They may reach down to the map's bottom margin, and scroll
 * past it.
 */
export class StatsPlace {
  /** The spot on a map of the given size. */
  static spot(map: StatsMap): StatsSpot {
    const top = map.width < NARROW ? EDGE + PILL_HEIGHT + EDGE : EDGE;
    return { top, maxHeight: Math.max(0, map.height - top - EDGE) };
  }
}
