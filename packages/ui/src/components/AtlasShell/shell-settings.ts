import {
  defaultSoundSettings,
  isWorldId,
  lightingPreferences,
  resolveLighting,
  worldIds,
  worlds,
  type Lighting,
  type LightingPreference,
  type SoundSettings,
  type World,
  type WorldId,
} from "@atlas/worlds";
import { useEffect, useState } from "react";

import { ShellHooks } from "./shell-hooks";
import { ShellPreferences } from "./preferences";
import type { AtlasShellProps } from "./types";

const darkQuery = "(prefers-color-scheme: dark)";

/** The settings the reader picks: the world, its lighting and the sound. */
export interface ShellSettingsState {
  /** The worlds this view offers. */
  offered: readonly WorldId[];
  worldId: WorldId;
  world: World;
  setWorldId(id: WorldId): void;
  lightingPreference: LightingPreference;
  setLightingPreference(preference: LightingPreference): void;
  /** Day or night, after following the device when the reader chose automatic. */
  lighting: Lighting;
  sound: SoundSettings;
  setSound(sound: SoundSettings): void;
}

/** The world, lighting and sound settings, remembered in this browser when asked. */
export class ShellSettings {
  /** The settings, starting from the props, then what this browser remembered. */
  static use(props: AtlasShellProps): ShellSettingsState {
    // Read once, so a storage that cannot be read warns once.
    const [remembered] = useState(() =>
      props.remember ? ShellPreferences.read() : {},
    );
    const offered = props.worlds ?? worldIds;
    const isOffered = (id: unknown): id is WorldId =>
      isWorldId(id) && offered.includes(id);
    const [worldId, setWorldId] = useState<WorldId>(() => {
      if (isOffered(props.initialWorld)) return props.initialWorld;
      if (isOffered(remembered.world)) return remembered.world;
      return isOffered("astronomer")
        ? "astronomer"
        : (offered[0] ?? "astronomer");
    });
    const [lightingPreference, setLightingPreference] =
      useState<LightingPreference>(
        props.initialLighting ??
          (lightingPreferences.includes(
            remembered.lighting as LightingPreference,
          )
            ? (remembered.lighting as LightingPreference)
            : "automatic"),
      );
    const deviceIsDark = ShellHooks.useMediaQuery(darkQuery);
    const [sound, setSound] = useState<SoundSettings>({
      ...defaultSoundSettings,
      ...remembered.sound,
      // A remembered "on" stays on. The browser still holds audio back until
      // the first click or tap, and the player resumes then.
      enabled: remembered.sound?.enabled ?? false,
    });
    ShellSettings.useRemember(
      props.remember,
      worldId,
      lightingPreference,
      sound,
    );
    ShellHooks.useAmbience(sound);
    return {
      offered,
      worldId,
      world: worlds[worldId],
      setWorldId,
      lightingPreference,
      setLightingPreference,
      lighting: resolveLighting(lightingPreference, deviceIsDark),
      sound,
      setSound,
    };
  }

  /** Keeps the world, lighting and sound settings in this browser as they change. */
  static useRemember(
    remember: boolean | undefined,
    world: WorldId,
    lighting: LightingPreference,
    sound: SoundSettings,
  ): void {
    useEffect(() => {
      if (remember)
        ShellPreferences.write({
          world,
          lighting,
          sound: {
            enabled: sound.enabled,
            volume: sound.volume,
            categories: sound.categories,
            background: sound.background,
            backgroundVolume: sound.backgroundVolume,
          },
        });
    }, [
      remember,
      world,
      lighting,
      sound.enabled,
      sound.volume,
      sound.categories,
      sound.background,
      sound.backgroundVolume,
    ]);
  }
}
