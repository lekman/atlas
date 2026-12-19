// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
/**
 * The whole Atlas view. Compact by default: a sidebar-width pane with a small
 * live map, the needs-you list and the latest log lines. Expand fills the
 * screen with the full map, the log in a column down the left and the HUD
 * down the right. One record is selected at a time: the HUD holds it with
 * its buttons, the map flies to it, the log narrows to it, and Details
 * opens a pane with everything known about it. On a phone, where the HUD
 * has no room, the selected record is a sheet along the bottom and the log
 * a short box.
 *
 * The same component serves Storybook, the web app and the Claude Artifact;
 * only where its data comes from differs.
 */
import { useRef } from "react";

import { worldStyle } from "../../theme";
import { ShellBar } from "./ShellBar";
import { ShellCompact } from "./ShellCompact";
import { ShellFull } from "./ShellFull";
import { ShellMap } from "./ShellMap";
import { ShellPopover } from "./ShellPopover";
import { ShellControls } from "./shell-controls";
import { ShellHooks } from "./shell-hooks";
import { ShellLayout } from "./shell-layout";
import { ShellLog } from "./shell-log";
import { ShellRecords } from "./shell-records";
import { ShellSelection } from "./shell-selection";
import { ShellSettings } from "./shell-settings";
import type { AtlasShellProps } from "./types";

export type { AtlasControl, AtlasMode, AtlasShellProps } from "./types";

/** The width below which the HUD is hidden, matching the stylesheet. */
const phoneQuery = "(max-width: 760px)";

/** The whole Atlas view, compact or full, on any dataset and in any world. */
export function AtlasShell(props: AtlasShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const settings = ShellSettings.use(props);
  const { world, worldId, sound, lighting } = settings;
  const view = ShellSelection.use(props, shellRef);
  const { mode, selected } = view;
  const isPhone = ShellHooks.useMediaQuery(phoneQuery);
  const map = ShellHooks.useMap(props, world, sound);
  const controls = ShellControls.use({ props, settings, view, map });
  const { dataset } = map;
  const log = ShellLog.use({ props, world, map, selected, isPhone });
  return (
    <div
      className="atlas"
      data-world={worldId}
      data-mode={mode}
      data-lighting={lighting}
      style={worldStyle(world, lighting)}
      ref={shellRef}
    >
      <ShellBar
        world={world}
        controls={controls.shown}
        popover={controls.popover}
        soundOn={sound.enabled}
        mode={mode}
        onToggle={controls.toggle}
        onSound={controls.toggleSound}
        onExpand={controls.toggleMode}
      />
      <ShellMap
        map={map}
        world={world}
        lighting={lighting}
        view={view}
        shellRef={shellRef}
        isPhone={isPhone}
        onTap={controls.closePopover}
      />
      {mode === "compact" ? (
        <ShellCompact
          dataset={dataset}
          world={world}
          entries={log.entries}
          now={props.logNow}
          onSelect={view.select}
          onOpenFull={() => view.setMode("full")}
        />
      ) : (
        <ShellFull
          dataset={dataset}
          world={world}
          isPhone={isPhone}
          viewport={ShellLayout.viewport(shellRef.current)}
          view={view}
          log={log}
          document={ShellRecords.document(dataset, selected, props.documents)}
          today={props.today ?? new Date().toISOString().slice(0, 10)}
          drawer={controls.drawer}
          onDrawerChange={controls.setDrawer}
          now={props.logNow}
          onAction={controls.action}
          onOpenInObsidian={(path) => props.onOpenInObsidian?.(path)}
        />
      )}
      {controls.popover && (
        <ShellPopover
          popover={controls.popover}
          settings={settings}
          {...(props.worlds ? { worlds: props.worlds } : {})}
          worldButton={controls.shown.includes("world")}
          onWorld={controls.chooseWorld}
          onWorldAndClose={controls.chooseWorldAndClose}
          onPreview={controls.preview}
        />
      )}
      <p
        className="atlas-toast"
        role="status"
        data-visible={controls.toast !== null}
      >
        {controls.toast}
      </p>
    </div>
  );
}
