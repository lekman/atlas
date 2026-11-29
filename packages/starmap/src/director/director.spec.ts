import { describe, expect, it } from "bun:test";

import { CameraDirector } from "./director";
import type { Cast, Shot } from "./types";

const cast: Cast = {
  ships: [
    { id: "ship-a", systemId: "alpha" },
    { id: "ship-b", systemId: "beta" },
  ],
  planets: [
    { id: "planet-a", systemId: "alpha" },
    { id: "planet-b", systemId: "beta" },
  ],
  systems: ["alpha", "beta"],
};
const working = (subject: string, system: string): Shot => ({
  kind: "ship-working",
  subject,
  systems: [system],
});

describe("CameraDirector", () => {
  it("walks the ladder when nothing is queued", () => {
    const director = new CameraDirector();
    expect(director.update(0, cast, null)?.kind).toBe("ship-working");
    expect(director.update(26, cast, null)?.kind).toBe("planet");
  });

  it("lets a queued shot in after the current one's minimum hold", () => {
    const director = new CameraDirector();
    director.update(0, cast, null);
    director.ask(
      { kind: "planet", subject: "planet-b", systems: ["beta"] },
      1,
      null,
    );
    expect(director.update(10, cast, null)?.subject).not.toBe("planet-b");
    expect(director.update(14, cast, null)?.subject).toBe("planet-b");
  });

  it("cuts in after 8 seconds for a shot that matters more", () => {
    const director = new CameraDirector();
    director.update(0, cast, null);
    director.ask(
      { kind: "ship-needs", subject: "ship-b", systems: ["beta"] },
      1,
      null,
    );
    expect(director.update(7, cast, null)?.kind).toBe("ship-working");
    expect(director.update(8, cast, null)?.kind).toBe("ship-needs");
  });

  it("drops a shot nobody saw within 25 seconds", () => {
    const director = new CameraDirector();
    director.update(0, cast, null);
    director.ask(
      { kind: "planet", subject: "planet-b", systems: ["beta"] },
      0,
      null,
    );
    expect(director.update(25, cast, null)?.subject).not.toBe("planet-b");
  });

  it("never leaves its scope in 2,000 seconds of events, and shows the galaxy without one", () => {
    const run = (scope: string | null) => {
      const director = new CameraDirector();
      const seen: Shot[] = [];
      for (let t = 0; t < 2000; t++) {
        if (t % 7 === 0)
          director.ask(
            working(t % 2 ? "ship-a" : "ship-b", t % 2 ? "alpha" : "beta"),
            t,
            scope,
          );
        if (t % 11 === 0)
          director.ask(
            { kind: "beam", subject: `beam-${t}`, systems: ["alpha", "beta"] },
            t,
            scope,
          );
        if (t % 13 === 0)
          director.ask(
            {
              kind: "ship-interstellar",
              subject: "ship-a",
              systems: ["alpha", "beta"],
            },
            t,
            scope,
          );
        const shot = director.update(t, cast, scope);
        if (shot) seen.push(shot);
      }
      return seen;
    };
    const scoped = run("alpha");
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped.every((s) => CameraDirector.inScope(s, "alpha"))).toBe(true);
    const open = run(null);
    expect(open.some((s) => s.kind === "galaxy" || s.systems.length > 1)).toBe(
      true,
    );
  });
});
