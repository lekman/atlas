import { ConsoleSettings } from "@atlas/ui/console";
import { syncLabel } from "@atlas/ui/sidebar";

import type { ConsoleState } from "./useConsole";

/** What the settings panel draws from. */
export interface SettingsPanelProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The console's settings: the rail's side, how focus shows, sound with a
 * preview, and when the worklist last synced.
 */
export function SettingsPanel({ state }: SettingsPanelProps) {
  const { frame, prefs, worklist } = state;
  return (
    <ConsoleSettings
      railSide={frame.railSide}
      onRailSide={frame.chooseRailSide}
      focusRing={frame.focusRing}
      onFocusRing={frame.chooseFocusRing}
      sound={prefs.sound}
      onSound={prefs.setSound}
      onPreview={prefs.preview}
      sync={syncLabel(
        {
          liveAt: worklist.liveAt,
          syncedAt: worklist.doc?.syncedAt ?? null,
        },
        state.now,
      )}
    />
  );
}
