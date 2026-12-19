// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { type SoundCue, type WorldId, worlds } from "@atlas/worlds";
import { useState } from "react";

import type { AtlasMap } from "../../useAtlasMap";
import type { InspectorAction } from "../Inspector";
import type { LogDrawer } from "../LogPanel";
import { ShellActions } from "./shell-actions";
import { ShellHooks } from "./shell-hooks";
import type { ShellSelectionState } from "./shell-selection";
import type { ShellSettingsState } from "./shell-settings";
import {
  allControls,
  type AtlasControl,
  type AtlasShellProps,
  type Popover,
} from "./types";

/** What the controls change. */
interface ControlsInput {
  props: AtlasShellProps;
  settings: ShellSettingsState;
  view: ShellSelectionState;
  map: Pick<AtlasMap, "dataset" | "fire" | "preview">;
}

/** The bar's buttons, the popover, the toast and the log drawer, and what each press does. */
export interface ShellControlsState {
  /** The buttons the bar shows. */
  shown: readonly AtlasControl[];
  popover: Popover;
  toggle(which: Exclude<Popover, null>): void;
  closePopover(): void;
  toast: string | null;
  drawer: LogDrawer;
  setDrawer(drawer: LogDrawer): void;
  toggleSound(): void;
  toggleMode(): void;
  chooseWorld(id: WorldId): void;
  /** Choose a world from the world button's popover, which then closes. */
  chooseWorldAndClose(id: WorldId): void;
  preview(cue: SoundCue): void;
  action(kind: InspectorAction, id: string): void;
}

/** The shell's controls and the state they keep. */
export class ShellControls {
  /** The controls. Escape steps back through what they opened. */
  static use({
    props,
    settings,
    view,
    map,
  }: ControlsInput): ShellControlsState {
    const [popover, setPopover] = useState<Popover>(null);
    const [drawer, setDrawer] = useState<LogDrawer>("shut");
    const [toast, setToast] = ShellHooks.useToast();
    const shown = props.controls ?? allControls;
    const { sound, setSound } = settings;
    ShellHooks.useEscape({
      popover,
      closePopover: () => setPopover(null),
      mode: view.mode,
      selected: view.selected,
      detailsOpen: view.detailsOpen,
      closeDetails: () => view.setDetailsOpen(false),
      deselect: view.deselect,
      ...(shown.includes("expand")
        ? { collapse: () => view.setMode("compact") }
        : {}),
    });
    // Every world draws the same layout, so switching world in place keeps
    // the camera and the saved view on the same part of the map.
    const chooseWorld = (id: WorldId) => {
      settings.setWorldId(id);
      setToast(`${worlds[id].name} world`);
    };
    return {
      shown,
      popover,
      toggle: (which) =>
        setPopover((current) => (current === which ? null : which)),
      closePopover: () => setPopover(null),
      toast,
      drawer,
      setDrawer,
      toggleSound: () => {
        setSound({ ...sound, enabled: !sound.enabled });
        setToast(sound.enabled ? "Sound off" : "Sound on");
      },
      toggleMode: () => view.setMode(view.mode === "full" ? "compact" : "full"),
      chooseWorld,
      chooseWorldAndClose: (id) => {
        chooseWorld(id);
        setPopover(null);
      },
      // Previewing is a click, which is what a browser needs before it
      // plays sound, so it also turns sound on.
      preview: (cue) => {
        setSound({ ...sound, enabled: true });
        map.preview(cue);
      },
      action: ShellActions.handler({
        dataset: map.dataset,
        fire: map.fire,
        deselect: view.deselect,
        openDetails: () => view.setDetailsOpen(true),
        toast: setToast,
        onAction: props.onAction,
      }),
    };
  }
}
