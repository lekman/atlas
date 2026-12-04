import { describe, expect, it } from "bun:test";

import { Settings } from "@atlas/starmap";

import { BeamClearing } from "./beam-clearing";
import type { BeamFeed, MapBeam } from "./beams";

const NOW = new Date("2026-11-30T12:00:00Z");

const beam = (key: string, since: string | null, question = "Which?") =>
  ({
    key,
    ship: null,
    asker: key,
    system: "Halcyon Labs",
    task: null,
    holding: true,
    since,
    question,
    steps: [],
    note: "",
    options: [],
    answerable: true,
  }) satisfies MapBeam;

const fresh = beam("ask:atlas:q-fresh", "2026-11-30T11:00:00Z");
const day = beam("ask:atlas:q-day", "2026-11-29T18:00:00Z");
const old = beam("ask:herdr:depot", "2026-11-28T12:00:00Z");
const timeless = beam("ask:herdr:server/t8", null);

const feed = (beams: MapBeam[], complete = true): BeamFeed => ({
  beams,
  now: NOW,
  pending: null,
  failed: null,
  complete,
  onSend: async () => true,
  onCopy: async () => true,
});

describe("BeamClearing", () => {
  it("keeps one id for the same beam, and a new one for a new question on the same key", () => {
    expect(BeamClearing.id(old)).toBe(BeamClearing.id({ ...old }));
    expect(BeamClearing.id(timeless)).not.toBe(
      BeamClearing.id({ ...timeless, question: "And now?" }),
    );
    expect(BeamClearing.id(old)).not.toBe(
      BeamClearing.id({ ...old, since: "2026-11-30T11:00:00Z" }),
    );
  });

  it("calls a beam old once it waited longer than the limit", () => {
    expect(BeamClearing.isOld(fresh, NOW, 6)).toBe(false);
    expect(BeamClearing.isOld(day, NOW, 6)).toBe(true);
    expect(BeamClearing.isOld(day, NOW, 24)).toBe(false);
    expect(BeamClearing.isOld(old, NOW, 24)).toBe(true);
  });

  it("names each age limit in words", () => {
    expect([6, 24, null].map((h) => BeamClearing.ageWords(h as 6))).toEqual([
      "6 hours",
      "24 hours",
      "Never",
    ]);
  });

  it("never ages a beam out with Never, or one with no start time", () => {
    expect(BeamClearing.isOld(old, NOW, null)).toBe(false);
    expect(BeamClearing.isOld(timeless, NOW, 6)).toBe(false);
  });

  it("says why a beam is left out: cleared by hand first, then old", () => {
    const clearing = {
      clearBeamsAfter: 24 as const,
      clearedBeams: [BeamClearing.id(old), BeamClearing.id(fresh)],
    };
    expect(BeamClearing.why(fresh, clearing, NOW)).toBe("cleared");
    expect(BeamClearing.why(old, clearing, NOW)).toBe("cleared");
    expect(BeamClearing.why(day, clearing, NOW)).toBeNull();
    const noneCleared = { ...clearing, clearedBeams: [] };
    expect(BeamClearing.why(old, noneCleared, NOW)).toBe("old");
  });

  it("hands the panel only the beams it shows, and the same feed when none is left out", () => {
    const all = feed([fresh, day, old, timeless]);
    const shown = BeamClearing.feed(all, {
      clearBeamsAfter: 24,
      clearedBeams: [BeamClearing.id(timeless)],
    });
    expect(shown.beams.map((b) => b.key)).toEqual([fresh.key, day.key]);
    const kept = feed([fresh]);
    expect(
      BeamClearing.feed(kept, { clearBeamsAfter: 6, clearedBeams: [] }),
    ).toBe(kept);
  });

  it("adds a cleared beam once", () => {
    const once = BeamClearing.clear([], old);
    expect(once).toEqual([BeamClearing.id(old)]);
    expect(BeamClearing.clear(once, old)).toEqual(once);
  });

  it("forgets a cleared beam once a complete feed no longer has it", () => {
    const cleared = [BeamClearing.id(old), BeamClearing.id(fresh)];
    expect(BeamClearing.prune(cleared, feed([fresh, day]))).toEqual([
      BeamClearing.id(fresh),
    ]);
    expect(BeamClearing.prune(cleared, feed([fresh, old]))).toBeNull();
  });

  it("saves Open comms and the pruned beams in one change, and nothing when neither moved", () => {
    const settings = {
      ...Settings.defaults(),
      clearedBeams: [BeamClearing.id(old)],
    };
    const both = BeamClearing.kept(settings, true, feed([fresh]));
    expect(both).toMatchObject({ openComms: true, clearedBeams: [] });
    expect(BeamClearing.kept(settings, true, feed([old]))).toMatchObject({
      openComms: true,
      clearedBeams: [BeamClearing.id(old)],
    });
    expect(BeamClearing.kept(settings, false, feed([fresh]))).toMatchObject({
      openComms: false,
      clearedBeams: [],
    });
    expect(BeamClearing.kept(settings, false, feed([old]))).toBeNull();
    expect(BeamClearing.kept(settings, false)).toBeNull();
  });

  it("forgets nothing while a source has not answered, or with no feed", () => {
    const cleared = [BeamClearing.id(old)];
    expect(BeamClearing.prune(cleared, feed([], false))).toBeNull();
    expect(BeamClearing.prune(cleared, undefined)).toBeNull();
    expect(BeamClearing.prune([], feed([]))).toBeNull();
  });
});
