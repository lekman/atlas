import { describe, expect, mock, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { defaultSoundSettings, worlds } from "@atlas/worlds";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ShellControls, type ShellControlsState } from "./shell-controls";
import type { AtlasControl } from "./types";

/** The controls a shell starts with, given the buttons it offers. */
function controls(shown?: readonly AtlasControl[]): ShellControlsState {
  let state: ShellControlsState | undefined;
  function Probe() {
    state = ShellControls.use({
      props: { dataset: sampleDataset, ...(shown ? { controls: shown } : {}) },
      settings: {
        offered: ["astronomer"],
        worldId: "astronomer",
        world: worlds.astronomer,
        setWorldId: mock(),
        lightingPreference: "automatic",
        setLightingPreference: mock(),
        lighting: "day",
        sound: defaultSoundSettings,
        setSound: mock(),
      },
      view: {
        mode: "compact",
        setMode: mock(),
        saved: {},
        selected: null,
        detailsOpen: false,
        setDetailsOpen: mock(),
        focus: null,
        zoom: null,
        setZoom: mock(),
        camera: null,
        setCamera: mock(),
        select: mock(),
        deselect: mock(),
      },
      map: { dataset: sampleDataset, fire: mock(), preview: mock() },
    });
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!state) throw new Error("the probe did not render");
  return state;
}

describe("ShellControls", () => {
  test("every button shows, with no popover, toast or open drawer", () => {
    const state = controls();
    expect(state.shown).toEqual([
      "world",
      "key",
      "sound",
      "expand",
      "settings",
    ]);
    expect(state.popover).toBeNull();
    expect(state.toast).toBeNull();
    expect(state.drawer).toBe("shut");
  });

  test("an app can offer only some buttons", () => {
    expect(controls(["sound", "settings"]).shown).toEqual([
      "sound",
      "settings",
    ]);
  });
});
