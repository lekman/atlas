import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { useCanvasInput } from "./useCanvasInput";

describe("useCanvasInput", () => {
  it("listens to nothing before there is a canvas, as on a first render on the server", () => {
    function Probe() {
      useCanvasInput({ current: null }, { current: null });
      return createElement("p", null, "drawn");
    }
    expect(renderToStaticMarkup(createElement(Probe))).toBe("<p>drawn</p>");
  });
});
