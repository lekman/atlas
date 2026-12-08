import { describe, expect, test } from "bun:test";
import { createElement, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { FrameWatch } from "./frame-watch";

describe("FrameWatch", () => {
  test("the width is the one given until the frame has measured itself", () => {
    let width = 0;
    function Probe() {
      const frame = useRef<HTMLDivElement>(null);
      FrameWatch.useInputMode(frame);
      width = FrameWatch.useWidth(frame, 420);
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    expect(width).toBe(420);
  });
});
