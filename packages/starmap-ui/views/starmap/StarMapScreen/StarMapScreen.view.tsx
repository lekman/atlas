// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { StarMapSettings } from "@atlas/starmap";
import { useEffect, useMemo, useState } from "react";

import { BeamOptions } from "../BeamOptions";
import { FleetOptions } from "../FleetOptions";
import { FleetRoster } from "../FleetRoster";
import { MapBeams } from "../MapBeams";
import { MapControls } from "../MapControls";
import { type Corner, MapPanel } from "../MapPanel";
import { MapStats } from "../MapStats";
import type { FrameReading } from "../meter";
import { Motion } from "../motion";
import { Roster } from "../roster";
import { StarMapView } from "../StarMapView";
import { Screen } from "../screen";
import { useBeamDesk } from "../useBeamDesk";
import { useStarMapSettings } from "../useStarMapSettings";
import type { StarMapScreenProps } from "./types";

/**
 * The Star Map with its panels: the fleet roster top left, the controls top
 * right, Beams bottom left and the XP window bottom right, each collapsing
 * to a pill. Open agent in the roster opens a ship's agent; a click on the
 * map itself does nothing, and a drag moves its view. Moving the view
 * while the director has the camera holds it there, and the Fleet panel
 * says so, until the reader presses Camera on auto or follows a ship. The fleet
 * keeps to the system in scope, as the map does; its "…" options group it
 * by status and hide docked ships, from the roster only. Beams leaves out
 * beams cleared by hand and those older than its age limit. The view,
 * detail, pace, fleet and beams options, followed ship and collapsed
 * panels are kept on this device; the system in scope is the console's own.
 * With stats, and Show stats on, the XP window sits at the bottom right,
 * clear of Controls above it and of Beams.
 */
export function StarMapScreen(props: StarMapScreenProps) {
  const { dataset, palette, scope } = props;
  const [settings, change] = useStarMapSettings();
  const [reading, setReading] = useState<FrameReading | null>(null);
  const beamsPanel = useBeamDesk(props.beams, settings, change);
  const { desk, setDesk } = beamsPanel;
  const viewing = useMemo(() => ({ ...settings, scope }), [settings, scope]);
  const rows = useMemo(
    () => Roster.rows(dataset, props.statusNames, scope),
    [dataset, props.statusNames, scope],
  );
  const shown = Roster.shown(rows, settings.hideIdle);
  const still = Motion.reduced();
  // Saves the settings, when they change.
  const maybe = (next: StarMapSettings | null) => void (next && change(next));
  // A held camera's place is gone with another scope or layout: back on auto.
  const release = () => maybe(Screen.release(settings));
  useEffect(release, [scope]);
  type Id = StarMapSettings["collapsed"][number];
  // One panel's place and state: collapsed as kept, toggled by its close button or pill.
  const slot = (id: Id, label: string, corner: Corner) => ({
    id,
    label,
    corner,
    still,
    collapsed: settings.collapsed.includes(id),
    onToggle: (which: Id) => change(Screen.toggle(settings, which)),
  });
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <StarMapView
        dataset={dataset}
        palette={palette}
        settings={viewing}
        onRelayout={release}
        onMove={() => maybe(Screen.hold(settings))}
        captionRaised={Boolean(props.beams && (desk.listOpen || desk.open))}
        onUnavailable={props.onUnavailable}
        onMeter={setReading}
        events={props.events}
      />
      {/* Before the panels, so on a narrow map an open panel draws over the cards rather than moving them. */}
      <MapStats
        {...props}
        settings={viewing}
        names={dataset.clients}
        room={{
          controlsOpen: !settings.collapsed.includes("controls"),
          beamsOpen: Boolean(beamsPanel.feed && (desk.listOpen || desk.open)),
        }}
        onWindow={(open) =>
          change({ ...settings, statsWindow: open ? "open" : "collapsed" })
        }
      />
      <MapPanel
        {...slot("roster", "Fleet", "top-left")}
        tools={
          <FleetOptions
            options={settings}
            idleWord={props.statusNames.idle}
            onChange={(patch) => change({ ...settings, ...patch })}
          />
        }
      >
        <FleetRoster
          rows={shown}
          grouped={settings.groupByStatus}
          hidden={rows.length - shown.length}
          palette={palette}
          following={settings.pinned}
          held={settings.camera === "free" && settings.view === "3d"}
          onAuto={() => change(Screen.follow(settings, null))}
          onFollow={(id) => change(Screen.follow(settings, id))}
          onOpen={props.onOpenAgent}
        />
      </MapPanel>
      <MapPanel {...slot("controls", "Controls", "top-right")}>
        <MapControls
          view={settings.view}
          detail={settings.detail}
          pace={settings.pace}
          reading={reading}
          scope={scope}
          systems={props.systems}
          onView={(view) => change(Screen.view(settings, view))}
          onDetail={(detail) => change({ ...settings, detail })}
          onPace={(pace) => change({ ...settings, pace })}
          onScope={props.onScope}
        />
      </MapPanel>
      {beamsPanel.feed ? (
        <MapBeams
          feed={beamsPanel.feed}
          desk={desk}
          onDesk={setDesk}
          waiting={palette.waiting}
          still={still}
          onClear={beamsPanel.clear}
          options={
            <BeamOptions
              clearAfter={settings.clearBeamsAfter}
              onClearAfter={beamsPanel.clearAfter}
            />
          }
          onFollow={(ship) => maybe(Screen.followBeam(settings, ship))}
        />
      ) : null}
    </div>
  );
}
