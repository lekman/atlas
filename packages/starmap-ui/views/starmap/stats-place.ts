/** One top corner's panel: whether it is open, and its size in pixels. */
export interface StatsSide {
  open: boolean;
  width: number;
  height: number;
}

/** Where the stats cards sit: pixels from the top, the left and the right of the map. */
export interface StatsSpot {
  top: number;
  left: number;
  right: number;
}

/** The margin at the map's edge and between panels, in pixels. */
const EDGE = 12;
/** The width a collapsed panel's pill may take, in pixels. */
const PILL_WIDTH = 140;
/** A pill's height, in pixels. */
const PILL_HEIGHT = 28;
/** The narrowest the cards may be, in pixels. */
const MIN_WIDTH = 200;

/**
 * Places the stats cards at the top centre, between the Fleet panel and the
 * controls, so they never cover either. When the gap is too narrow, the
 * cards move down below the taller of the two, or below their pills.
 */
export class StatsPlace {
  /** The spot for a map `width` pixels wide, with the panels in its two top corners. */
  static spot(width: number, left: StatsSide, right: StatsSide): StatsSpot {
    const taken = (side: StatsSide) =>
      side.open ? EDGE + side.width + EDGE : EDGE + PILL_WIDTH;
    const fromLeft = taken(left);
    const fromRight = taken(right);
    if (width - fromLeft - fromRight >= MIN_WIDTH)
      return { top: EDGE, left: fromLeft, right: fromRight };
    const below = (side: StatsSide) => (side.open ? side.height : PILL_HEIGHT);
    return {
      top: EDGE + Math.max(below(left), below(right)) + EDGE,
      left: EDGE,
      right: EDGE,
    };
  }
}
