import { describe, expect, spyOn, test } from "bun:test";
import { defaultSoundSettings } from "@atlas/worlds";

import { ShellPreferences } from "./preferences";

/** A storage that holds one value, as the browser's would. */
function store(value: string | null) {
  const kept = new Map<string, string>();
  if (value !== null) kept.set(ShellPreferences.key, value);
  return {
    kept,
    get: () => ({
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, text: string) => void kept.set(key, text),
    }),
  };
}

const sound = {
  volume: 0.4,
  categories: defaultSoundSettings.categories,
  enabled: true,
  background: "off" as const,
  backgroundVolume: 0.2,
};

describe("ShellPreferences", () => {
  test("reads a world, a lighting and sound settings of the right shape", () => {
    const { get } = store(
      JSON.stringify({ world: "mariner", lighting: "night", sound }),
    );
    expect(ShellPreferences.read(get)).toEqual({
      world: "mariner",
      lighting: "night",
      sound,
    });
  });

  test("drops fields of the wrong shape", () => {
    const { get } = store(
      JSON.stringify({
        world: "nowhere",
        lighting: "dusk",
        sound: { ...sound, volume: 2 },
      }),
    );
    expect(ShellPreferences.read(get)).toEqual({});
  });

  test("reads nothing when nothing was kept", () => {
    expect(ShellPreferences.read(store(null).get)).toEqual({});
  });

  test("reads nothing when the stored text is not JSON, and says why", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(ShellPreferences.read(store("{not json").get)).toEqual({});
      expect(warn).toHaveBeenCalledWith(
        "Atlas could not read the saved preferences",
        expect.any(SyntaxError),
      );
    } finally {
      warn.mockRestore();
    }
  });

  test("keeps only the sound fields it knows", () => {
    expect(
      ShellPreferences.sound({ ...sound, background: 7, extra: true }),
    ).toEqual({
      volume: 0.4,
      categories: defaultSoundSettings.categories,
      enabled: true,
      backgroundVolume: 0.2,
    });
    expect(ShellPreferences.sound(null)).toBeUndefined();
  });

  test("writes the preferences as JSON, and a blocked storage changes nothing", () => {
    const { kept, get } = store(null);
    ShellPreferences.write({ world: "astronomer" }, get);
    expect(kept.get(ShellPreferences.key)).toBe('{"world":"astronomer"}');
    expect(() =>
      ShellPreferences.write({}, () => {
        throw new Error("blocked");
      }),
    ).not.toThrow();
  });
});
