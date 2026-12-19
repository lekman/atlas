// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Camera } from "@atlas/worlds";
import { type RefObject, useEffect, useState } from "react";

import { ShellLayout } from "./shell-layout";
import { ShellSavedView } from "./saved-view";
import type { AtlasMode, AtlasShellProps, SavedView } from "./types";

/** A request to zoom the full view in to one client. */
interface Zoom {
  clientId: string;
  request: number;
}

/** What the reader looks at: the mode, the one selected record and the camera. */
export interface ShellSelectionState {
  mode: AtlasMode;
  setMode(mode: AtlasMode): void;
  /** The view this tab saved before a reload. */
  saved: SavedView;
  selected: string | null;
  detailsOpen: boolean;
  setDetailsOpen(open: boolean): void;
  /** The record the map flies to. */
  focus: string | null;
  zoom: Zoom | null;
  setZoom(zoom: Zoom): void;
  camera: Camera | null;
  setCamera(camera: Camera): void;
  /** Select a record, from the map, a list or a link, and fly to it. */
  select(id: string): void;
  /** Clear the selection and close its details. */
  deselect(): void;
}

/** The mode, the selection and the camera, kept for this tab when asked. */
export class ShellSelection {
  /**
   * The selection state. Collapse keeps the selection, so Expand comes back
   * to it. A reload, such as the one after a deploy, comes back to the same
   * view: the selection, the open details and where the map was looking.
   */
  static use(
    props: AtlasShellProps,
    shellRef: RefObject<HTMLDivElement | null>,
  ): ShellSelectionState {
    const [mode, setMode] = useState<AtlasMode>(props.initialMode ?? "compact");
    const [saved] = useState<SavedView>(() =>
      props.remember ? ShellSavedView.read() : {},
    );
    const [selected, setSelected] = useState<string | null>(
      props.initialSelection ?? saved.selected ?? null,
    );
    const [detailsOpen, setDetailsOpen] = useState(
      !props.initialSelection && saved.detailsOpen === true && !!saved.selected,
    );
    const [zoom, setZoom] = useState<Zoom | null>(
      props.initialClient
        ? { clientId: props.initialClient, request: 0 }
        : null,
    );
    const [focus, setFocus] = useState<string | null>(
      props.initialSelection ?? null,
    );
    const [camera, setCamera] = useState<Camera | null>(null);
    useEffect(() => {
      if (!props.remember) return;
      const view = ShellLayout.savedView(camera, shellRef.current, saved.view);
      ShellSavedView.write({
        ...(selected ? { selected } : {}),
        ...(selected && detailsOpen ? { detailsOpen: true } : {}),
        ...(view ? { view } : {}),
      });
    }, [props.remember, selected, detailsOpen, camera, saved.view, shellRef]);
    return {
      mode,
      setMode,
      saved,
      selected,
      detailsOpen,
      setDetailsOpen,
      focus,
      zoom,
      setZoom,
      camera,
      setCamera,
      select: (id) => {
        setMode("full");
        setSelected(id);
        setFocus(null);
        window.setTimeout(() => setFocus(id), 20);
      },
      deselect: () => {
        setSelected(null);
        setDetailsOpen(false);
      },
    };
  }
}
