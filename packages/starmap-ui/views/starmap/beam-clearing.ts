import type { BeamAge, StarMapSettings } from "@atlas/starmap";

import type { BeamFeed, MapBeam } from "./beams";

/** The settings that decide which beams the panel leaves out. */
type Clearing = Pick<StarMapSettings, "clearBeamsAfter" | "clearedBeams">;

/** Why a beam is left out of the Beams panel: cleared by hand, or older than the limit. */
export type ClearedWhy = "cleared" | "old";

/** FNV-1a over a text, in base 36: a short id that stays the same for the same text. */
const fingerprint = (text: string) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
};

/**
 * Which beams the Beams panel leaves out: those the reader cleared by hand,
 * and those that waited longer than the age limit. Leaving a beam out
 * changes nothing at its source: the agent is not answered or told, and
 * Beam still lists the ask.
 */
export class BeamClearing {
  /**
   * The id a cleared beam is kept by: its key, with when it started and
   * what it asks. A terminal keeps one key for every question it asks, so
   * a new question from it gets a new id and shows again.
   */
  static id(beam: MapBeam): string {
    return `${fingerprint(beam.key)}-${fingerprint(`${beam.since ?? ""}\n${beam.question}`)}`;
  }

  /** An age limit in words, as the menu and Settings show it: "6 hours", or "Never". */
  static ageWords(hours: BeamAge): string {
    return hours === null ? "Never" : `${hours} hours`;
  }

  /** Whether a beam waited longer than `hours`. A beam with no start time, or no limit, never has. */
  static isOld(beam: MapBeam, now: Date, hours: BeamAge): boolean {
    const at = Date.parse(beam.since ?? "");
    if (hours === null || Number.isNaN(at)) return false;
    return now.getTime() - at > hours * 3600000;
  }

  /** Why a beam is left out, or null when the panel shows it. */
  static why(beam: MapBeam, clearing: Clearing, now: Date): ClearedWhy | null {
    if (clearing.clearedBeams.includes(BeamClearing.id(beam))) return "cleared";
    return BeamClearing.isOld(beam, now, clearing.clearBeamsAfter)
      ? "old"
      : null;
  }

  /** The feed with only the beams the panel shows; the same feed when it leaves none out. */
  static feed(feed: BeamFeed, clearing: Clearing): BeamFeed {
    const beams = feed.beams.filter(
      (beam) => BeamClearing.why(beam, clearing, feed.now) === null,
    );
    return beams.length === feed.beams.length ? feed : { ...feed, beams };
  }

  /** The cleared ids with this beam's added; the same list when it is there already. */
  static clear(cleared: readonly string[], beam: MapBeam): string[] {
    const id = BeamClearing.id(beam);
    return cleared.includes(id) ? [...cleared] : [...cleared, id];
  }

  /**
   * The cleared ids whose beam still exists, or null when none needs
   * dropping. Only a complete feed can say a beam is gone, so nothing is
   * dropped while a source has not answered.
   */
  static prune(cleared: readonly string[], feed?: BeamFeed): string[] | null {
    if (!feed?.complete || !cleared.length) return null;
    const live = new Set(feed.beams.map(BeamClearing.id));
    const kept = cleared.filter((id) => live.has(id));
    return kept.length === cleared.length ? null : kept;
  }

  /**
   * The settings to save for the Beams panel's state: Open comms as the
   * panel has it, and the cleared beams pruned against the feed. Null when
   * neither differs from what is saved.
   */
  static kept(
    settings: StarMapSettings,
    comms: boolean,
    feed?: BeamFeed,
  ): StarMapSettings | null {
    const clearedBeams = BeamClearing.prune(settings.clearedBeams, feed);
    if (!clearedBeams && comms === settings.openComms) return null;
    return {
      ...settings,
      openComms: comms,
      clearedBeams: clearedBeams ?? settings.clearedBeams,
    };
  }
}
