/** The gap between the list or its pill and the details window, in pixels. */
const GAP = 12;
/** A collapsed panel's pill height, in pixels. */
const PILL = 28;

/** Where the Beams list and its details window sit at the bottom centre. */
export class BeamLayout {
  /**
   * The width of the list and the window: the space between the log and
   * the legend with the same gap each side, or across the bottom on a
   * narrow screen.
   */
  static readonly WIDTH =
    "max(min(460px, calc(100% - 648px)), min(320px, calc(100% - 24px)))";

  /** How far above the bottom edge the window sits: above the open list, or above its pill. */
  static windowBottom(listOpen: boolean, listHeight: number): number {
    return GAP + (listOpen ? listHeight : PILL) + GAP;
  }
}
