import type { Box } from "./label-room";

/** The parts of the Star Map screen that sit over the map: panels, their pills and the stats card. */
const OVER_THE_MAP = ".starmap-panel, .starmap-pill, .starmap-stats";

/** The boxes of what sits over the map, for labels to keep clear of. */
export class PanelBoxes {
  /**
   * Every panel, pill and stats card beside the map in `screen`, in CSS
   * pixels from the map's top left corner `origin`. A hidden or collapsed
   * panel takes no room.
   */
  static of(screen: Element | null, origin: DOMRect): Box[] {
    if (!screen) return [];
    return [...screen.querySelectorAll<HTMLElement>(OVER_THE_MAP)].flatMap(
      (element) => {
        const box = element.getBoundingClientRect();
        const shown =
          box.width > 0 &&
          box.height > 0 &&
          getComputedStyle(element).visibility !== "hidden";
        return shown
          ? [
              {
                left: box.left - origin.left,
                top: box.top - origin.top,
                right: box.right - origin.left,
                bottom: box.bottom - origin.top,
              },
            ]
          : [];
      },
    );
  }
}
