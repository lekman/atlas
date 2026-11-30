import { describe, expect, it } from "bun:test";

import { BEAM_LIMIT, Beams, type MapBeam } from "./beams";

const beam = (key: string, since: string | null, ship = key): MapBeam => ({
  key,
  ship,
  asker: `Agent ${key}`,
  system: "Halcyon Labs",
  task: "Cut-over",
  holding: true,
  since,
  question: "Which day?",
  steps: [],
  note: "",
  options: [],
  answerable: true,
});
const now = new Date("2026-11-30T12:00:00Z");

describe("Beams", () => {
  it("lists the oldest first, without the answered, at most ten", () => {
    const list = [
      beam("b", "2026-11-30T11:00:00Z"),
      beam("a", "2026-11-30T10:00:00Z"),
      beam("c", "2026-11-30T11:30:00Z"),
    ];
    expect(Beams.shown(list).map((b) => b.key)).toEqual(["a", "b", "c"]);
    expect(Beams.shown(list, ["a"]).map((b) => b.key)).toEqual(["b", "c"]);
    const many = Array.from({ length: 14 }, (_, i) =>
      beam(`k${i}`, `2026-11-30T10:${String(i).padStart(2, "0")}:00Z`),
    );
    expect(Beams.shown(many)).toHaveLength(BEAM_LIMIT);
  });

  it("keeps beams with no time in the order they came", () => {
    const list = [beam("x", null), beam("y", null)];
    expect(Beams.shown(list).map((b) => b.key)).toEqual(["x", "y"]);
  });

  it("says how long a beam waited", () => {
    expect(Beams.waited("2026-11-30T11:59:40Z", now)).toBe(
      "waiting under a minute",
    );
    expect(Beams.waited("2026-11-30T11:48:00Z", now)).toBe("waiting 12m");
    expect(Beams.waited("2026-11-30T09:00:00Z", now)).toBe("waiting 3h");
    expect(Beams.waited("2026-11-26T12:00:00Z", now)).toBe("waiting 4d");
    expect(Beams.waited(null, now)).toBeNull();
  });

  it("writes the meta line from the system, task, holding state and wait", () => {
    expect(Beams.meta(beam("a", "2026-11-30T11:48:00Z"), now)).toBe(
      "Halcyon Labs · Cut-over · holding · waiting 12m",
    );
    expect(
      Beams.meta({ ...beam("a", null), holding: false, task: null }, now),
    ).toBe("Halcyon Labs · still working");
  });

  it("makes only http and https addresses into links", () => {
    expect(
      Beams.parts(
        "See https://example.com/a and javascript:alert(1) or ftp://x",
      ),
    ).toEqual([
      { text: "See ", href: null },
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: " and javascript:alert(1) or ftp://x", href: null },
    ]);
    expect(Beams.parts("http://a.test")).toEqual([
      { text: "http://a.test", href: "http://a.test" },
    ]);
  });

  it("finds a ship's beam, and steps through the list without passing its ends", () => {
    const list = [beam("a", null), beam("b", null, "ship-b"), beam("c", null)];
    expect(Beams.ofShip(list, "ship-b")).toBe("b");
    expect(Beams.ofShip(list, "nobody")).toBeNull();
    expect(Beams.position(list, "b")).toEqual({ at: 2, of: 3 });
    expect(Beams.step(list, "b", 1)).toBe("c");
    expect(Beams.step(list, "c", 1)).toBeNull();
    expect(Beams.step(list, "a", -1)).toBeNull();
    expect(Beams.step(list, "gone", 1)).toBeNull();
  });
});
