import { describe, expect, it } from "bun:test";

import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { CameraRig } from "./rig";
import { FOV, type Stage } from "./types";

const stageOf = (stars: Vector[]): Stage => ({
  ship: () => null,
  planet: () => null,
  system: () => null,
  systems: () => stars,
});

/** The angle in degrees between where the camera looks and a point. */
const offAxis = (position: Vector, target: Vector, point: Vector) => {
  const look = Vectors.subtract(target, position);
  const to = Vectors.subtract(point, position);
  const cos =
    Vectors.dot(look, to) / (Vectors.length(look) * Vectors.length(to));
  return (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
};

describe("CameraRig.chart", () => {
  for (const [name, stars] of [
    [
      "lopsided stars",
      [
        [0, 0, 0],
        [1, 0, 0],
        [10_000, 0, 0],
      ],
    ],
    [
      "two far stars",
      [
        [-10_000, 0, 0],
        [10_000, 0, 0],
      ],
    ],
  ] as Array<[string, Vector[]]>)
    it(`keeps every star inside the view: ${name}`, () => {
      for (const aspect of [16 / 9, 9 / 16])
        for (const elapsed of [0, 40, 120]) {
          const pose = CameraRig.chart(
            stageOf(stars),
            null,
            elapsed,
            0,
            aspect,
          );
          const vertical = FOV.chart / 2;
          const half = Math.min(
            vertical,
            (Math.atan(Math.tan((vertical * Math.PI) / 180) * aspect) * 180) /
              Math.PI,
          );
          for (const star of stars)
            expect(offAxis(pose.position, pose.target, star)).toBeLessThan(
              half,
            );
        }
    });
});
