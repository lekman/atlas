import { afterEach, describe, expect, it } from "bun:test";

import { CanvasFit } from "./fit";

const real = globalThis.ResizeObserver;
afterEach(() => {
  globalThis.ResizeObserver = real;
});

describe("CanvasFit", () => {
  it("reports each new size, and stops when asked", () => {
    let report: (
      entries: Array<{ contentRect: { width: number; height: number } }>,
    ) => void = () => undefined;
    let stopped = false;
    globalThis.ResizeObserver = class {
      constructor(callback: typeof report) {
        report = callback;
      }
      observe = () => undefined;
      disconnect() {
        stopped = true;
      }
    } as unknown as typeof ResizeObserver;
    const sizes: number[][] = [];
    const stop = CanvasFit.observe({} as Element, (w, h, r) =>
      sizes.push([w, h, r]),
    );
    report([{ contentRect: { width: 640, height: 480 } }]);
    expect(sizes).toEqual([[640, 480, globalThis.devicePixelRatio ?? 1]]);
    stop();
    expect(stopped).toBe(true);
  });
});
