import {
  defaultSoundSettings,
  isBackgroundChoice,
  isWorldId,
  lightingPreferences,
  type LightingPreference,
  type SoundSettings,
} from "@atlas/worlds";

import type { Preferences } from "./types";

/** Where the preferences are read from and written to. */
type Store = () => Pick<Storage, "getItem" | "setItem">;

const browser: Store = () => window.localStorage;

/** The world, lighting and sound settings this browser remembers. */
export class ShellPreferences {
  /** The local storage key the preferences are kept under. */
  static readonly key = "atlas.preferences";

  /**
   * What this browser remembered, keeping only fields of the right shape.
   * Storage is outside the app's control, so nothing read from it is trusted:
   * a stray or edited value is dropped rather than spread into state.
   */
  static read(store: Store = browser): Preferences {
    try {
      const raw = store().getItem(ShellPreferences.key);
      const stored: unknown = raw ? JSON.parse(raw) : {};
      if (typeof stored !== "object" || stored === null) return {};
      const { world, lighting, sound } = stored as Record<string, unknown>;
      const preferences: Preferences = {};
      if (isWorldId(world)) preferences.world = world;
      if (lightingPreferences.includes(lighting as LightingPreference))
        preferences.lighting = lighting as LightingPreference;
      const remembered = ShellPreferences.sound(sound);
      if (remembered) preferences.sound = remembered;
      return preferences;
    } catch (error) {
      // Blocked storage or an edited value: the view starts from the defaults.
      console.warn("Atlas could not read the saved preferences", error);
      return {};
    }
  }

  /** The sound settings in a stored value, or nothing when they are not of the right shape. */
  static sound(sound: unknown): Preferences["sound"] {
    if (typeof sound !== "object" || sound === null) return undefined;
    const { volume, categories, enabled, background, backgroundVolume } =
      sound as Record<string, unknown>;
    const known = defaultSoundSettings.categories;
    const valid =
      typeof volume === "number" &&
      volume >= 0 &&
      volume <= 1 &&
      typeof categories === "object" &&
      categories !== null &&
      Object.keys(known).every(
        (key) =>
          typeof (categories as Record<string, unknown>)[key] === "boolean",
      );
    if (!valid) return undefined;
    return {
      ...(typeof enabled === "boolean" ? { enabled } : {}),
      ...(isBackgroundChoice(background) ? { background } : {}),
      ...(typeof backgroundVolume === "number" &&
      backgroundVolume >= 0 &&
      backgroundVolume <= 1
        ? { backgroundVolume }
        : {}),
      volume,
      categories: Object.fromEntries(
        Object.keys(known).map((key) => [
          key,
          (categories as Record<string, boolean>)[key],
        ]),
      ) as SoundSettings["categories"],
    };
  }

  /** Keeps the preferences in this browser, when it allows storage. */
  static write(preferences: Preferences, store: Store = browser): void {
    try {
      store().setItem(ShellPreferences.key, JSON.stringify(preferences));
    } catch {
      // Private windows and blocked storage: the view works without it.
    }
  }
}
