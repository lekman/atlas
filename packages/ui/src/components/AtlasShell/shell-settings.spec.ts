import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { defaultSoundSettings } from "@atlas/worlds";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ShellSettings, type ShellSettingsState } from "./shell-settings";
import type { AtlasShellProps } from "./types";

/** The settings a shell with these props starts with. */
function settings(props: Partial<AtlasShellProps> = {}): ShellSettingsState {
  let state: ShellSettingsState | undefined;
  function Probe() {
    state = ShellSettings.use({ dataset: sampleDataset, ...props });
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!state) throw new Error("the probe did not render");
  return state;
}

describe("ShellSettings", () => {
  test("opens in Astronomer, automatic lighting, with sound off", () => {
    const state = settings();
    expect(state.worldId).toBe("astronomer");
    expect(state.world.name).toBe("Astronomer");
    expect(state.lightingPreference).toBe("automatic");
    expect(state.lighting).toBe("day");
    expect(state.sound).toEqual({ ...defaultSoundSettings, enabled: false });
  });

  test("opens in the world asked for, when the view offers it", () => {
    expect(settings({ initialWorld: "mariner" }).worldId).toBe("mariner");
    expect(
      settings({ initialWorld: "mariner", worlds: ["astronomer"] }).worldId,
    ).toBe("astronomer");
  });

  test("without Astronomer on offer, opens in the first world offered", () => {
    const state = settings({ worlds: ["mariner"] });
    expect(state.worldId).toBe("mariner");
    expect(state.offered).toEqual(["mariner"]);
  });

  test("night lighting asked for is kept", () => {
    const state = settings({ initialLighting: "night" });
    expect(state.lightingPreference).toBe("night");
    expect(state.lighting).toBe("night");
  });
});
