import type { SoundCue, WorldId } from "@atlas/worlds";

import { KeyPanel } from "../KeyPanel";
import { SoundPanel } from "../SoundPanel";
import { WorldPicker } from "../WorldPicker";
import type { ShellSettingsState } from "./shell-settings";
import type { Popover } from "./types";

/** What the popover under the bar takes. */
export interface ShellPopoverProps {
  /** Which popover is open. */
  popover: Exclude<Popover, null>;
  /** The world, its lighting and the sound, and how to change each. */
  settings: Pick<
    ShellSettingsState,
    | "world"
    | "worldId"
    | "offered"
    | "lightingPreference"
    | "setLightingPreference"
    | "sound"
    | "setSound"
  >;
  /** The worlds the app limits the view to, if it does. */
  worlds?: readonly WorldId[];
  /** Whether the bar has its own world button, so settings need not offer the choice. */
  worldButton: boolean;
  /** A world was picked. */
  onWorld(id: WorldId): void;
  /** A world was picked from the world button's popover, which then closes. */
  onWorldAndClose(id: WorldId): void;
  /** A cue was previewed, which also turns sound on. */
  onPreview(cue: SoundCue): void;
}

/** The popover under the bar: the world picker, the key, or the settings. */
export function ShellPopover(props: ShellPopoverProps) {
  const { popover, settings } = props;
  const { world, worldId } = settings;
  return (
    <div className="atlas-popover">
      {popover === "world" && (
        <WorldPicker
          current={worldId}
          {...(props.worlds ? { worlds: props.worlds } : {})}
          lighting={settings.lightingPreference}
          onLightingChange={settings.setLightingPreference}
          onChange={props.onWorldAndClose}
        />
      )}
      {popover === "key" && <KeyPanel world={world} />}
      {popover === "settings" && (
        <SoundPanel
          settings={settings.sound}
          onChange={settings.setSound}
          onPreview={props.onPreview}
        >
          {/* The world is chosen here when the bar has no world button.
              The panel stays open, so the reader sees the new world and
              can set its lighting. Lighting shows only for a world with
              a night of its own. */}
          {settings.offered.length > 1 && !props.worldButton && (
            <WorldPicker
              variant="section"
              current={worldId}
              worlds={settings.offered}
              {...(world.night
                ? {
                    lighting: settings.lightingPreference,
                    onLightingChange: settings.setLightingPreference,
                  }
                : {})}
              onChange={props.onWorld}
            />
          )}
        </SoundPanel>
      )}
    </div>
  );
}
