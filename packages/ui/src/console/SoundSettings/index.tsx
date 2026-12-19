// biome-ignore-all lint/a11y/useAriaPropsForRole: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import {
  type BackgroundChoice,
  backgrounds,
  type SoundSettings as Sound,
  type SoundCategory,
  type SoundCue,
} from "@atlas/worlds/looks";
import { useId } from "react";

/** What the sound settings show and report. */
export interface SoundSettingsProps {
  /** The sound settings kept on this device. */
  sound: Sound;
  /** Called with the whole settings after any change. */
  onSound(sound: Sound): void;
  /** Plays one cue, so the reader hears what they are switching on. */
  onPreview(cue: SoundCue): void;
}

const categoryNames: Array<[SoundCategory, string, SoundCue]> = [
  ["message", "Agent to agent", "message"],
  ["status", "Status changes", "status"],
  ["external", "Outside systems", "external"],
  ["needs", "Needs you and blocked", "needs"],
];

const backgroundChoices: Array<{
  id: BackgroundChoice;
  name: string;
  description: string;
}> = [
  { id: "off", name: "Off", description: "No background sound." },
  ...backgrounds,
];

/**
 * The console's sound settings: the master switch and volume, a switch
 * and a preview per category, and the background ambience with its own
 * volume. Sound is off until the reader turns it on, as every world keeps.
 */
export function SoundSettings({
  sound,
  onSound,
  onPreview,
}: SoundSettingsProps) {
  const id = useId();
  const set = (patch: Partial<Sound>) => onSound({ ...sound, ...patch });
  return (
    <>
      <fieldset className="console-settings-group">
        <legend className="console-label">Sound</legend>
        <label className="console-settings-row">
          <span>Sound on</span>
          <input
            type="checkbox"
            role="switch"
            className="console-toggle"
            checked={sound.enabled}
            onChange={(e) => set({ enabled: e.target.checked })}
          />
        </label>
        <label className="console-settings-row">
          <span>Volume</span>
          <input
            type="range"
            className="console-range"
            min={0}
            max={1}
            step={0.05}
            value={sound.volume}
            disabled={!sound.enabled}
            onChange={(e) => set({ volume: Number(e.target.value) })}
          />
        </label>
        {categoryNames.map(([category, name, cue]) => (
          <div key={category} className="console-settings-row">
            <label className="console-settings-check">
              <input
                type="checkbox"
                role="switch"
                className="console-toggle"
                checked={sound.categories[category]}
                disabled={!sound.enabled}
                onChange={(e) =>
                  set({
                    categories: {
                      ...sound.categories,
                      [category]: e.target.checked,
                    },
                  })
                }
              />
              <span>{name}</span>
            </label>
            <button
              type="button"
              className="console-secondary console-settings-play"
              aria-label={`Play ${name.toLowerCase()}`}
              onClick={() => onPreview(cue)}
            >
              Play
            </button>
          </div>
        ))}
      </fieldset>

      <fieldset className="console-settings-group">
        <legend className="console-label">Background</legend>
        <div className="console-choices">
          {backgroundChoices.map((option) => (
            <label key={option.id} className="console-choice">
              <input
                type="radio"
                name={`${id}-background`}
                value={option.id}
                checked={sound.background === option.id}
                onChange={() =>
                  set({
                    background: option.id,
                    // Choosing a background is a request to hear it.
                    enabled: option.id === "off" ? sound.enabled : true,
                  })
                }
              />
              <span>
                <strong>{option.name}</strong>
                <em>{option.description}</em>
              </span>
            </label>
          ))}
        </div>
        <label className="console-settings-row">
          <span>Background volume</span>
          <input
            type="range"
            className="console-range"
            min={0}
            max={1}
            step={0.05}
            value={sound.backgroundVolume}
            disabled={sound.background === "off"}
            onChange={(e) => set({ backgroundVolume: Number(e.target.value) })}
          />
        </label>
      </fieldset>
    </>
  );
}
