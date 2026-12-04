import {
  rememberedFocusRing,
  rememberedRailSide,
  rememberFocusRing,
  rememberRailSide,
  type FocusRing,
  type RailSide,
} from "@atlas/ui/console";
import { useState } from "react";

/**
 * The console frame's own settings: which side the rail sits on and how
 * focus shows, both kept on this device, and whether the settings panel
 * is open.
 */
export function useFrameSettings() {
  const [railSide, setRailSide] = useState(rememberedRailSide);
  const [focusRing, setFocusRing] = useState(rememberedFocusRing);
  const [settingsOpen, setSettingsOpen] = useState(false);
  return {
    railSide,
    /** Moves the rail and keeps the choice. */
    chooseRailSide: (side: RailSide) => {
      setRailSide(side);
      rememberRailSide(side);
    },
    focusRing,
    /** Changes how focus shows and keeps the choice. */
    chooseFocusRing: (ring: FocusRing) => {
      setFocusRing(ring);
      rememberFocusRing(ring);
    },
    settingsOpen,
    closeSettings: () => setSettingsOpen(false),
    toggleSettings: () => setSettingsOpen((open) => !open),
  };
}
