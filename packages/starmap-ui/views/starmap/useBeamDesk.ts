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
  // Open comms is kept on this device, so it is still on after a restart.
  useEffect(() => {
    if (desk.comms !== settings.openComms)
      change({ ...settings, openComms: desk.comms });
  }, [desk.comms]);
  useEffect(() => {
    const kept = BeamClearing.prune(settings.clearedBeams, feed);
    if (kept) change({ ...settings, clearedBeams: kept });
  }, [feed]);
  return {
    desk,
    setDesk,
    /** The feed without the beams left out, or undefined with no feed. */
    feed: feed && BeamClearing.feed(feed, settings),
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
