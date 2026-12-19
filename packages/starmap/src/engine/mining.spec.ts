// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet, type Ship } from "../fleet";
import { GalaxyLayout } from "../layout";
import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { Mining } from "./mining";

const galaxy = GalaxyLayout.build(sampleDataset);
const item = galaxy.tasks[0]!;

/** A ship in a fleet of its own, and how the map reads its rock. */
const scene = (over: Partial<Ship> = {}) => {
  const fleet = new Fleet(galaxy);
  const ship = fleet.add("a", "A", item.systemId, "running", []);
  Object.assign(ship, over);
  const where = (s: Ship): Vector => fleet.position(s.id, 0)!;
  const rock = (s: Ship) => Mining.rock(fleet, galaxy, s, 0, where);
  return { fleet, ship, where, rock };
};

describe("Mining", () => {
  it("mines the rock of the task a ship works on", () => {
    const { ship, rock } = scene({ target: { kind: "task", id: item.id } });
    expect(rock(ship)).toMatchObject({
      id: item.id,
      size: item.size,
      position: GalaxyLayout.taskAt(galaxy, item, 0),
    });
  });

  it("mines a loose rock beside a ship that works on no task the map knows", () => {
    const { ship, rock, where } = scene();
    const loose = rock(ship)!;
    expect(loose.id).toBe("loose:a");
    const distance = Vectors.distance(where(ship), loose.position);
    expect(distance).toBeGreaterThan(loose.size + 2);
    expect(distance).toBeLessThan(loose.size + 5);
    expect(Mining.loose([{ rock: loose }, { rock: loose }])).toEqual([loose]);
  });

  it("mines nothing unless the ship works", () => {
    for (const mode of ["parked", "transit", "waiting", "blocked"] as const) {
      const { ship, rock } = scene({ mode });
      expect(rock(ship)).toBeNull();
    }
  });

  it("sends a craft with no work of its own to its parent's rock", () => {
    const { fleet, ship, rock } = scene();
    const craft = fleet.add("b", "B", item.systemId, "running", []);
    craft.parent = ship.id;
    expect(rock(craft)).toEqual(rock(ship));
    ship.mode = "waiting";
    expect(rock(craft)).toBeNull();
  });

  it("hits the near side of the rock, at its surface", () => {
    const rock = Mining.beside("a", [10, 0, 0]);
    const hit = Mining.hit(rock, [10, 0, 0]);
    expect(Vectors.distance(hit, rock.position)).toBeCloseTo(rock.size * 0.92);
    expect(Vectors.distance(hit, [10, 0, 0])).toBeLessThan(
      Vectors.distance(rock.position, [10, 0, 0]),
    );
    expect(Mining.hit(rock, rock.position)).toEqual(rock.position);
  });

  it("leaves task rocks out of the loose ones", () => {
    const { ship, rock } = scene({ target: { kind: "task", id: item.id } });
    expect(Mining.loose([{ rock: rock(ship) }, { rock: null }])).toEqual([]);
  });
});
