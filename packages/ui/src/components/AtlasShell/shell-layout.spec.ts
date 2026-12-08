import { describe, expect, test } from "bun:test";

import { ShellLayout } from "./shell-layout";

/** A box at these edges, as `getBoundingClientRect` gives it. */
const rect = (left: number, top: number, right: number, bottom: number) => ({
  getBoundingClientRect: () => ({ left, top, right, bottom }),
});

/** A shell whose parts sit in the boxes given, by selector. */
function shell(parts: Record<string, ReturnType<typeof rect>>, size = 0) {
  return {
    clientWidth: size,
    clientHeight: size,
    querySelector: (selector: string) => parts[selector] ?? null,
  } as unknown as HTMLElement;
}

describe("ShellLayout", () => {
  const canvas = rect(0, 0, 1000, 800);

  test("the clear area sits between the bar, the log column and the HUD", () => {
    const area = ShellLayout.focusArea(
      shell({
        canvas,
        ".atlas-bar": rect(0, 0, 1000, 50),
        ".atlas-hud": rect(700, 50, 1000, 800),
        ".atlas-log-panel": rect(0, 50, 300, 800),
      }),
      false,
    );
    expect(area).toEqual({ left: 312, top: 50, right: 688, bottom: 800 });
  });

  test("on a phone the log is a box below the map", () => {
    const area = ShellLayout.focusArea(
      shell({ canvas, ".atlas-log-panel": rect(0, 600, 1000, 800) }),
      true,
    );
    expect(area).toEqual({ left: 0, top: 0, right: 1000, bottom: 588 });
  });

  test("no area before the canvas is drawn", () => {
    expect(ShellLayout.focusArea(shell({}), false)).toBeNull();
    expect(ShellLayout.focusArea(null, false)).toBeNull();
  });

  test("the viewport is the shell's size, or zero before it is drawn", () => {
    expect(ShellLayout.viewport(shell({}, 400))).toEqual({
      width: 400,
      height: 400,
    });
    expect(ShellLayout.viewport(null)).toEqual({ width: 0, height: 0 });
  });

  test("the saved view is the map point in the middle of the shell", () => {
    const camera = { x: 100, y: 50, scale: 2 };
    expect(ShellLayout.savedView(camera, shell({}, 400), undefined)).toEqual({
      x: 50,
      y: 75,
      scale: 2,
    });
    const before = { x: 1, y: 2, scale: 3 };
    expect(ShellLayout.savedView(camera, shell({}, 0), before)).toBe(before);
    expect(ShellLayout.savedView(null, shell({}, 400), before)).toBe(before);
  });
});
