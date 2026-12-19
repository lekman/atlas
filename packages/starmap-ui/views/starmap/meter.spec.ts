// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { FrameMeter } from "./meter";

const size = { width: 800, height: 600, ratio: 1.5 };

describe("FrameMeter", () => {
  it("reads once a second: frames per second, the slowest frame and the drawn size", () => {
    const meter = new FrameMeter();
    let reading = null;
    for (let i = 0; i <= 60 && !reading; i++)
      reading = meter.tick(i * (1000 / 60) + (i === 30 ? 20 : 0), size);
    expect(reading).toEqual({
      fps: 60,
      slowest: 37,
      width: 1200,
      height: 900,
      ratio: 1.5,
    });
    expect(FrameMeter.words(reading!)).toBe(
      "60 fps, slowest 37 ms, 1200 × 900 at 1.5×",
    );
  });

  it("says nothing before a second has passed", () => {
    const meter = new FrameMeter();
    expect(meter.tick(0, size)).toBeNull();
    expect(meter.tick(500, size)).toBeNull();
  });
});
