import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { useHeight } from "./useHeight";

describe("useHeight", () => {
  it("is zero before anything is measured, as on a first render on the server", () => {
    let height: number | undefined;
    function Probe() {
      height = useHeight({ current: null });
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    expect(height).toBe(0);
  });
});
