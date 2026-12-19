// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { Fleet, Happening, Landing } from "../fleet";
import type { Vector } from "../types";
import { LiveBeams, type Places } from "./beams";
import { BEAM_LIFE, OUTSIDE_BEAMS } from "./types";

const places: Places = {
  ships: new Map<string, Vector>([
    ["a", [0, 0, 0]],
    ["b", [10, 0, 0]],
  ]),
  tasks: new Map<string, Vector>([["rock", [100, 5, 100]]]),
  systems: new Map<string, Vector>([["star", [2000, 0, 0]]]),
};

const inbound = (
  key: string,
  target: Landing = { kind: "task", id: "rock" },
): Happening => ({
  kind: "inbound",
  target,
  systems: ["star"],
  source: "github",
  text: "Merged",
  key,
});

describe("LiveBeams", () => {
  it("runs a message from ship to ship, and leaves other happenings alone", () => {
    const beams = new LiveBeams();
    beams.add(
      { kind: "beam", from: "a", to: "b", systems: ["star"], text: "Ready" },
      0,
    );
    beams.add({ kind: "arrived", ship: "a", systems: ["star"] }, 0);
    const [drawn, ...rest] = beams.draw(1, places, false);
    expect(rest).toHaveLength(0);
    expect(drawn).toMatchObject({
      kind: "message",
      from: [0, 0, 0],
      to: [10, 0, 0],
      age: 1,
    });
  });

  it("brings an outside event down onto its target from high above it, the same side for the same key", () => {
    const beams = new LiveBeams();
    beams.add(inbound("pr:12"), 0);
    beams.add(inbound("pr:12", { kind: "system", id: "star" }), 0);
    const [rock, star] = beams.draw(1, places, false);
    expect(rock!.kind).toBe("outside");
    expect(rock!.to).toEqual([100, 5, 100]);
    expect(rock!.from[1]).toBe(5 + OUTSIDE_BEAMS.height);
    expect(Math.abs(rock!.from[0] - 100)).toBeLessThanOrEqual(
      OUTSIDE_BEAMS.side,
    );
    expect(Math.abs(rock!.from[2] - 100)).toBeLessThanOrEqual(
      OUTSIDE_BEAMS.side,
    );
    expect(star!.to).toEqual([2000, 0, 0]);
    expect(star!.from[0] - 2000).toBeCloseTo(rock!.from[0] - 100);
    expect(LiveBeams.lift("pr:12")).toEqual(LiveBeams.lift("pr:12"));
    expect(LiveBeams.lift("pr:13")).not.toEqual(LiveBeams.lift("pr:12"));
  });

  it("keeps only a few outside beams live, dropping the oldest, and never a message for them", () => {
    const beams = new LiveBeams();
    beams.add(
      { kind: "beam", from: "a", to: "b", systems: [], text: "Ready" },
      0,
    );
    for (let i = 0; i < OUTSIDE_BEAMS.most + 2; i++)
      beams.add(inbound(`merge:${i}`), i * 0.1);
    const drawn = beams.draw(1, places, false);
    const outside = drawn.filter((b) => b.kind === "outside");
    expect(outside).toHaveLength(OUTSIDE_BEAMS.most);
    const from = (i: number) =>
      LiveBeams.at(
        { kind: "task", id: "rock", lift: LiveBeams.lift(`merge:${i}`) },
        places,
      )!;
    expect(outside.map((b) => b.from)).toEqual([from(2), from(3), from(4)]);
    expect(drawn.filter((b) => b.kind === "message")).toHaveLength(1);
  });

  it("shows under reduced motion, drops a beam whose body is gone, and ends with its life", () => {
    const beams = new LiveBeams();
    beams.add(inbound("pr:1"), 0);
    beams.add(inbound("pr:2", { kind: "task", id: "gone" }), 0);
    const [still, ...rest] = beams.draw(1, places, true);
    expect(rest).toHaveLength(0);
    expect(still!.opacity).toBeGreaterThan(0);
    expect(beams.draw(BEAM_LIFE, places, false)).toEqual([]);
  });

  const message = (from: string, to: string): Happening => ({
    kind: "beam",
    from,
    to,
    systems: ["star"],
    text: "Ready",
  });

  it("keeps a message for the life the reader set, one beam for each pair of ships", () => {
    const beams = new LiveBeams(() => 300);
    beams.add(message("a", "b"), 0);
    beams.add(message("b", "a"), 100);
    const [only, ...rest] = beams.draw(200, places, false);
    expect(rest).toHaveLength(0);
    expect(only).toMatchObject({ from: [10, 0, 0], to: [0, 0, 0], age: 100 });
    expect(beams.draw(399, places, false)).toHaveLength(1);
    expect(beams.draw(400, places, false)).toEqual([]);
  });

  it("drops a message when either ship leaves for another client, even if it is back by the next frame", () => {
    const beams = new LiveBeams(() => 300);
    beams.add(message("a", "b"), 0);
    beams.add(
      { kind: "departed", ship: "b", systems: ["star"], interstellar: false },
      1,
    );
    expect(beams.draw(2, places, false)).toHaveLength(1);
    beams.add(
      { kind: "departed", ship: "b", systems: ["star"], interstellar: true },
      3,
    );
    expect(beams.draw(4, places, false)).toEqual([]);
    beams.add(message("a", "b"), 5);
    expect(beams.draw(6, places, false)).toHaveLength(1);
  });

  it("drops a message once either ship moves to another client", () => {
    const fleet = {
      ships: new Map([
        ["a", { id: "a", systemId: "s1" }],
        ["b", { id: "b", systemId: "s1" }],
      ]),
    } as unknown as Fleet;
    const beams = new LiveBeams(() => 300);
    beams.add(message("a", "b"), 0, fleet);
    const at = (a: string) => ({
      ...places,
      shipSystems: new Map([
        ["a", a],
        ["b", "s1"],
      ]),
    });
    expect(beams.draw(10, at("s1"), false)).toHaveLength(1);
    expect(beams.draw(11, at("s2"), false)).toEqual([]);
    expect(beams.draw(12, at("s1"), false)).toEqual([]);
  });
});
