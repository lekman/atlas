// biome-ignore-all lint/a11y/useAriaPropsForRole: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { MESSAGE_BEAM_MINUTES, type StarMapSettings } from "@atlas/starmap";
import { MapControls } from "@atlas/starmap-ui";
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
 * the map, and how long a message between agents stays drawn. They are
 * the same settings the Map keeps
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
        <SettingsSwitch
          label="Group fleet by status"
          checked={settings.groupByStatus}
          onChange={(groupByStatus) => set({ groupByStatus })}
        />
        <SettingsSwitch
          label={`Hide ${idleWord} (idle) ships`}
          checked={settings.hideIdle}
          onChange={(hideIdle) => set({ hideIdle })}
        />
        <SettingsSwitch
          label="Show stats"
          checked={settings.showStats}
          onChange={(showStats) => set({ showStats })}
        />
        <MessageMinutes
          minutes={settings.messageBeamMinutes}
          onChange={(messageBeamMinutes) => set({ messageBeamMinutes })}
        />
      </fieldset>
    </div>
  );
}

/** One on and off row of the group, a switch with its words beside it. */
function SettingsSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange(on: boolean): void;
}) {
  return (
    <label className="console-settings-row">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        className="console-toggle"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

/** How long a message between two agents stays on the map, in minutes. */
function MessageMinutes({
  minutes,
  onChange,
}: {
  minutes: number;
  onChange(minutes: (typeof MESSAGE_BEAM_MINUTES)[number]): void;
}) {
  return (
    <label className="console-settings-row">
      <span>Show messages between agents for</span>
      <select
        className="console-state"
        aria-label="Show messages between agents for"
        data-state="set"
        value={String(minutes)}
        onChange={(e) =>
          onChange(
            MESSAGE_BEAM_MINUTES.find((m) => String(m) === e.target.value) ?? 5,
          )
        }
      >
        {MESSAGE_BEAM_MINUTES.map((m) => (
          <option key={m} value={String(m)}>
            {m} minutes
          </option>
        ))}
      </select>
    </label>
  );
}
