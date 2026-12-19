// biome-ignore-all lint/a11y/useAriaPropsForRole: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import {
  BEAM_AGES,
  MESSAGE_BEAM_MINUTES,
  type StarMapSettings,
} from "@atlas/starmap";
import { BeamClearing, MapControls } from "@atlas/starmap-ui";
import { astronomer } from "@atlas/worlds";

/** Props of the Map group in the console's settings. */
export interface MapSettingsProps {
  /** The Star Map's settings on this device, as the Map reads them. */
  settings: StarMapSettings;
  /** Called with the settings after one change, to apply and keep them. */
  onChange(next: StarMapSettings): void;
  /** The world's word for idle, for the hide choice; the console's world says "docked". */
  idleWord?: string;
}

/**
 * The Map group in the console's settings: the Star Map's own controls
 * (view, detail and pace), the Fleet panel's two options, grouping by
 * status and hiding docked ships, Show stats, the cards at the top of
 * the map, and how old a beam may get before the Beams panel leaves it
 * out. They are the same settings the Map keeps
 * on this device, so a change here shows on the Map, and a change on the
 * Map shows here. The system in scope is the console's, so it is not here.
 */
export function MapSettings({
  settings,
  onChange,
  idleWord = astronomer.statusNames.idle,
}: MapSettingsProps) {
  const set = (patch: Partial<StarMapSettings>) =>
    onChange({ ...settings, ...patch });
  return (
    <div className="console-settings">
      <fieldset className="console-settings-group">
        <legend className="console-label">Map</legend>
        <MapControls
          view={settings.view}
          detail={settings.detail}
          pace={settings.pace}
          onView={(view) => set({ view })}
          onDetail={(detail) => set({ detail })}
          onPace={(pace) => set({ pace })}
        />
        <label className="console-settings-row">
          <span>Group fleet by status</span>
          <input
            type="checkbox"
            role="switch"
            className="console-toggle"
            checked={settings.groupByStatus}
            onChange={(e) => set({ groupByStatus: e.target.checked })}
          />
        </label>
        <label className="console-settings-row">
          <span>Hide {idleWord} (idle) ships</span>
          <input
            type="checkbox"
            role="switch"
            className="console-toggle"
            checked={settings.hideIdle}
            onChange={(e) => set({ hideIdle: e.target.checked })}
          />
        </label>
        <label className="console-settings-row">
          <span>Show stats</span>
          <input
            type="checkbox"
            role="switch"
            className="console-toggle"
            checked={settings.showStats}
            onChange={(e) => set({ showStats: e.target.checked })}
          />
        </label>
        <label className="console-settings-row">
          <span>Clear beams older than</span>
          <select
            className="console-state"
            aria-label="Clear beams older than"
            data-state="set"
            value={String(settings.clearBeamsAfter)}
            onChange={(e) =>
              set({
                clearBeamsAfter:
                  BEAM_AGES.find((h) => String(h) === e.target.value) ?? null,
              })
            }
          >
            {BEAM_AGES.map((hours) => (
              <option key={String(hours)} value={String(hours)}>
                {BeamClearing.ageWords(hours)}
              </option>
            ))}
          </select>
        </label>
        <label className="console-settings-row">
          <span>Show messages between agents for</span>
          <select
            className="console-state"
            aria-label="Show messages between agents for"
            data-state="set"
            value={String(settings.messageBeamMinutes)}
            onChange={(e) =>
              set({
                messageBeamMinutes:
                  MESSAGE_BEAM_MINUTES.find(
                    (m) => String(m) === e.target.value,
                  ) ?? 5,
              })
            }
          >
            {MESSAGE_BEAM_MINUTES.map((minutes) => (
              <option key={minutes} value={String(minutes)}>
                {minutes} minutes
              </option>
            ))}
          </select>
        </label>
      </fieldset>
    </div>
  );
}
