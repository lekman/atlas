import type { Lighting, World } from "@atlas/worlds";
import type { RefObject } from "react";

import type { AtlasMap } from "../../useAtlasMap";
import { WorldCanvas } from "../WorldCanvas";
import { ShellLabels } from "./shell-labels";
import { ShellLayout } from "./shell-layout";
import { ShellRecords } from "./shell-records";
import type { ShellSelectionState } from "./shell-selection";

/** What the map in the shell takes. */
export interface ShellMapProps {
  map: Pick<AtlasMap, "scene" | "dataset">;
  world: World;
  lighting: Lighting;
  /** The mode, the selection and the camera. */
  view: ShellSelectionState;
  /** The shell around the map, to find the area left clear of the panels. */
  shellRef: RefObject<HTMLDivElement | null>;
  isPhone: boolean;
  /** A tap on the full map, which closes any popover. */
  onTap(): void;
}

/**
 * The map. In compact a tap on a record selects it and opens the full view,
 * and a tap on empty space only opens it. A double tap on a system zooms
 * the full view in to it.
 */
export function ShellMap(props: ShellMapProps) {
  const { map, world, view } = props;
  return (
    <WorldCanvas
      initialView={view.saved.view ?? null}
      scene={map.scene}
      world={world}
      detail={view.mode}
      lighting={props.lighting}
      selectedId={view.selected}
      focusId={view.focus}
      focusWith={ShellRecords.focusWith(map.dataset, view.focus)}
      focusArea={() =>
        ShellLayout.focusArea(props.shellRef.current, props.isPhone)
      }
      label={ShellLabels.map(world, map.dataset)}
      onCameraChange={view.setCamera}
      zoomClientId={view.zoom?.clientId ?? null}
      zoomRequest={view.zoom?.request ?? 0}
      onOpenSystem={(clientId) => {
        view.setMode("full");
        view.setZoom({ clientId, request: Date.now() });
      }}
      onSelect={(id) => {
        if (view.mode === "compact") {
          if (id) view.select(id);
          else view.setMode("full");
        } else {
          if (id) view.select(id);
          props.onTap();
        }
      }}
    />
  );
}
