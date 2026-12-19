// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { useMenu } from "./useMenu";

/** Runs the hook once, as a first render on the server does, and returns what it gave. */
const firstRender = () => {
  let out: ReturnType<typeof useMenu> | undefined;
  function Probe() {
    out = useMenu();
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  return out!;
};

describe("useMenu", () => {
  it("starts closed, with no place and no elements yet", () => {
    const menu = firstRender();
    expect(menu.open).toBe(false);
    expect(menu.place).toEqual({});
    expect(menu.button.current).toBeNull();
    expect(menu.menu.current).toBeNull();
  });

  it("does nothing for a key while there is no menu to move in", () => {
    const menu = firstRender();
    let prevented = false;
    menu.onKey({
      key: "a",
      preventDefault: () => {
        prevented = true;
      },
    } as never);
    expect(prevented).toBe(false);
  });
});
