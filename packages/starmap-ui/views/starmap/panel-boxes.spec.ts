import { afterEach, describe, expect, it } from "bun:test";

import { PanelBoxes } from "./panel-boxes";

const real = globalThis.getComputedStyle;
afterEach(() => {
  globalThis.getComputedStyle = real;
});

/** An element whose box and visibility are set. */
const element = (
  box: { left: number; top: number; width: number; height: number },
  visibility = "visible",
) => ({
  visibility,
  getBoundingClientRect: () => ({
    ...box,
    right: box.left + box.width,
    bottom: box.top + box.height,
  }),
});

describe("PanelBoxes", () => {
  it("measures what is shown over the map from the map's corner", () => {
    const shown = element({ left: 900, top: 20, width: 100, height: 40 });
    const hidden = element(
      { left: 0, top: 0, width: 300, height: 200 },
      "hidden",
    );
    const empty = element({ left: 0, top: 0, width: 0, height: 0 });
    globalThis.getComputedStyle = ((e: { visibility: string }) => ({
      visibility: e.visibility,
    })) as never;
    let asked = "";
    const screen = {
      querySelectorAll: (selector: string) => {
        asked = selector;
        return [shown, hidden, empty];
      },
    } as unknown as Element;
    const origin = { left: 10, top: 10 } as DOMRect;
    expect(PanelBoxes.of(screen, origin)).toEqual([
      { left: 890, top: 10, right: 990, bottom: 50 },
    ]);
    expect(asked).toContain(".starmap-panel");
    expect(asked).toContain(".starmap-pill");
    expect(asked).toContain(".starmap-stats");
  });

  it("finds nothing without a screen", () => {
    expect(PanelBoxes.of(null, {} as DOMRect)).toEqual([]);
  });
});
