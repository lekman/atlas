import { useStarMapSettings } from "@atlas/starmap-ui";
import { ConsoleSettings } from "@atlas/ui/console";
import { MapSettings } from "@atlas/ui/console/map-settings";
import { syncLabel } from "@atlas/ui/sidebar";

import type { ConsoleState } from "./useConsole";

/** What the settings panel draws from. */
export interface SettingsPanelProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The console's settings: the rail's side and order, how focus shows, sound with a
 * preview, and when the worklist last synced. Below them, the Map's: the
 * same view, detail, pace and fleet options the Map's own panels change,
 * read from and kept in the same place on this device.
 */
export function SettingsPanel({ state }: SettingsPanelProps) {
  const { frame, prefs, worklist } = state;
  const [map, setMap] = useStarMapSettings();
  return (
    <>
      <ConsoleSettings
        railSide={frame.railSide}
        onRailSide={frame.chooseRailSide}
        railOrder={frame.railOrder}
        onRailOrder={frame.chooseRailOrder}
        railHidden={frame.railHidden}
        onRailHidden={frame.chooseRailHidden}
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
      <MapSettings settings={map} onChange={setMap} />
    </>
  );
}
