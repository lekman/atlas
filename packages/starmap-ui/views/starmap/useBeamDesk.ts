import type { BeamAge, StarMapSettings } from "@atlas/starmap";
import { useEffect, useState } from "react";

import { BeamClearing } from "./beam-clearing";
import { BeamDesk } from "./beam-desk";
import type { BeamFeed } from "./beams";

/**
 * The Beams panel's state on the Star Map screen, and what of it is kept
 * in the Star Map's settings: Open comms, the beams cleared by hand, and
 * how old a beam may get. The panel gets the feed without the beams left
 * out, and a cleared beam is forgotten once a complete feed no longer has
 * it. Clearing sends nothing to the agent.
 */
export function useBeamDesk(
  feed: BeamFeed | undefined,
  settings: StarMapSettings,
  change: (next: StarMapSettings) => void,
) {
  const [desk, setDesk] = useState(() => ({
    ...BeamDesk.initial(),
    comms: settings.openComms,
  }));
  // Open comms is kept on this device, so it is still on after a restart,
  // and a cleared beam that is gone is forgotten. One save holds both, so
  // neither overwrites the other when they change in the same render.
  useEffect(() => {
    const next = BeamClearing.kept(settings, desk.comms, feed);
    if (next) change(next);
  }, [desk.comms, feed]);
  const shown = feed && BeamClearing.feed(feed, settings);
  return {
    desk,
    setDesk,
    /** The feed without the beams left out, or undefined with no feed. */
    feed: shown,
    /** Opens the beam a ship raised, with the list; false when it raised none the panel shows. */
    pick: (ship: string) => {
      const picked = BeamDesk.pickShip(desk, shown?.beams ?? [], ship);
      if (picked) setDesk(picked);
      return picked !== null;
    },
    /** Clears the beam with this key from the panel. */
    clear: (key: string) => {
      const beam = feed?.beams.find((b) => b.key === key);
      if (!beam) return;
      const clearedBeams = BeamClearing.clear(settings.clearedBeams, beam);
      change({ ...settings, clearedBeams });
    },
    /** Sets how old a beam may get before the panel leaves it out. */
    clearAfter: (hours: BeamAge) =>
      change({ ...settings, clearBeamsAfter: hours }),
  };
}
