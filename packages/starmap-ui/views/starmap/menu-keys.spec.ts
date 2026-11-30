import { describe, expect, it } from "bun:test";

import { MenuKeys } from "./menu-keys";

describe("MenuKeys", () => {
  it("moves down and up with wrapping, and to the ends", () => {
    expect(MenuKeys.move("ArrowDown", 0, 2)).toEqual({ to: 1 });
    expect(MenuKeys.move("ArrowDown", 1, 2)).toEqual({ to: 0 });
    expect(MenuKeys.move("ArrowUp", 0, 2)).toEqual({ to: 1 });
    expect(MenuKeys.move("ArrowDown", -1, 2)).toEqual({ to: 0 });
    expect(MenuKeys.move("Home", 1, 3)).toEqual({ to: 0 });
    expect(MenuKeys.move("End", 0, 3)).toEqual({ to: 2 });
  });

  it("closes on Escape and Tab, and ignores other keys", () => {
    expect(MenuKeys.move("Escape", 0, 2)).toEqual({ close: true });
    expect(MenuKeys.move("Tab", 0, 0)).toEqual({ close: true });
    expect(MenuKeys.move("a", 0, 2)).toBeNull();
    expect(MenuKeys.move("ArrowDown", 0, 0)).toBeNull();
  });
});
