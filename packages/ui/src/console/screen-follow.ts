/** Where a scrolled box stands: how far it is scrolled, its own height, and its content's. */
export interface ScrollPlace {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
}

/** How close to the end, in pixels, still counts as at the end. */
const SLACK = 24;

/**
 * Whether a terminal screen follows its newest output. It follows while
 * the reader is at the end, and stops once they scroll up to read, so new
 * output never pulls the text from under them. Scrolling back to the end
 * follows again.
 */
export class ScreenFollow {
  /** Whether the box is scrolled to its end, within a few pixels. */
  static atEnd(place: ScrollPlace): boolean {
    return place.scrollHeight - place.scrollTop - place.clientHeight <= SLACK;
  }

  /** The scroll position that shows the end of the content. */
  static end(place: ScrollPlace): number {
    return Math.max(0, place.scrollHeight - place.clientHeight);
  }
}
