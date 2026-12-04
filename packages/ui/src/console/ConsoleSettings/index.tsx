import {
  backgrounds,
  type BackgroundChoice,
  type SoundCategory,
  type SoundCue,
  type SoundSettings,
} from "@atlas/worlds/looks";
import { useId } from "react";

import { SectionHeading } from "../SectionHeading";
import {
  focusRings,
  railSides,
  type FocusRing,
  type RailSide,
} from "../layout";
import { SegmentedSwitch } from "../SegmentedSwitch";

export interface ConsoleSettingsProps {
  sound: SoundSettings;
  onSound(sound: SoundSettings): void;
  /** Plays one cue, so the reader hears what they are switching on. */
  onPreview(cue: SoundCue): void;
  /** How fresh the worklist is: "Live", "Synced 08:15", and why. */
  sync: { text: string; title: string; tone?: "normal" | "err" };
  /** The menu's edge, and a change to it. Leave out to show no menu choice. */
  railSide?: RailSide;
  onRailSide?(side: RailSide): void;
  /** When the focus outline shows, and a change to it. Leave out to show no choice. */
  focusRing?: FocusRing;
  onFocusRing?(ring: FocusRing): void;
}

const focusRingNames: Record<FocusRing, string> = {
  keyboard: "Keyboard only",
  off: "Off",
};

const railSideNames: Record<RailSide, string> = {
  left: "Left",
  right: "Right",
  bottom: "Bottom",
};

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
 * The console's settings, as the sidebar keeps them on this device: where
 * the menu sits, when the focus outline shows, the sound switches and
 * volume, and the background ambience. The console has
 * one look, so there is no choice of world or lighting. A change applies
 * and is saved at once.
 */
export function ConsoleSettings({
  sound,
  onSound,
  onPreview,
  sync,
  railSide,
  onRailSide,
  focusRing,
  onFocusRing,
}: ConsoleSettingsProps) {
  const id = useId();
  const set = (patch: Partial<SoundSettings>) =>
    onSound({ ...sound, ...patch });
  return (
    <div className="console-settings">
      <SectionHeading title="Settings" />
      <p
        className="console-settings-sync"
        data-tone={sync.tone ?? "normal"}
        title={sync.title}
      >
        Worklist: {sync.text}
      </p>

      {railSide && onRailSide ? (
        <div className="console-settings-group">
          <h2 className="console-label">Menu</h2>
          <div className="console-settings-row">
            <span>Menu position</span>
            <SegmentedSwitch
              label="Menu position"
              options={railSides.map((side) => ({
                value: side,
                name: railSideNames[side],
              }))}
              value={railSide}
              onChange={onRailSide}
            />
          </div>
          {focusRing && onFocusRing ? (
            <div className="console-settings-row">
              <span title="The outline around the control that has keyboard focus. Off hides it while you move with Tab too.">
                Focus outline
              </span>
              <SegmentedSwitch
                label="Focus outline"
                options={focusRings.map((ring) => ({
                  value: ring,
                  name: focusRingNames[ring],
                }))}
                value={focusRing}
                onChange={onFocusRing}
              />
            </div>
          ) : null}
        </div>
      ) : null}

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
    </div>
  );
}
