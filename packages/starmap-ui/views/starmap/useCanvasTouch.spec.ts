import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { useCanvasTouch } from "./useCanvasTouch";

describe("useCanvasTouch", () => {
  it("says no touch was a gesture before anything listens, as on a first render on the server", () => {
    let gestured: (() => boolean) | undefined;
    function Probe() {
      gestured = useCanvasTouch({ current: null }, { current: null });
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    expect(gestured?.()).toBe(false);
  });
});
