import type { StarMapSettings } from "@atlas/starmap";
import { useContext, useMemo, useState } from "react";

import { BeamDesk } from "../beam-desk";
import { StarMapSettingsStore } from "../designs";
import { FleetRoster } from "../FleetRoster";
import { MapControls } from "../MapControls";
import { MapBeams } from "../MapBeams";
import { LogLines } from "../log-lines";
import { MapLegend } from "../MapLegend";
import { MapLog } from "../MapLog";
import { type Corner, MapPanel } from "../MapPanel";
import type { FrameReading } from "../meter";
import { Motion } from "../motion";
import { Roster } from "../roster";
import { Screen } from "../screen";
import { StarMapView } from "../StarMapView";
import type { StarMapScreenProps } from "./types";

const narrow = () => (globalThis.innerWidth ?? 1024) < 640;

/**
 * The Star Map with its panels: the fleet roster top left, the controls top
 * right, the log bottom left, the legend bottom right and Beams bottom centre, each collapsing
 * to a pill. A click on a ship with an open beam opens the beam. The fleet
 * keeps to the system in scope, as the map does. The view, detail, pace,
 * followed ship and collapsed panels are kept on this device; the system in
 * scope is the console's own.
 */
export function StarMapScreen(props: StarMapScreenProps) {
  const { dataset, palette, scope } = props;
  const store = useContext(StarMapSettingsStore);
  const [settings, setSettings] = useState(() =>
    Screen.initial(store.load(), narrow()),
  );
  const [reading, setReading] = useState<FrameReading | null>(null);
  const [desk, setDesk] = useState(BeamDesk.initial);
  const beams = props.beams?.beams ?? [];
  const change = (next: StarMapSettings) => {
    setSettings(next);
    store.save(next);
  };
  const viewing = useMemo(() => ({ ...settings, scope }), [settings, scope]);
  const rows = useMemo(
    () => Roster.rows(dataset, props.statusNames, scope),
    [dataset, props.statusNames, scope],
  );
  const still = Motion.reduced();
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
        onPick={(ship) => {
          const picked = BeamDesk.pickShip(desk, beams, ship);
          if (picked) setDesk(picked);
          else props.onOpenAgent(ship);
        }}
        captionRaised={Boolean(props.beams && (desk.listOpen || desk.open))}
        onUnavailable={props.onUnavailable}
        onMeter={setReading}
        events={props.events}
      />
      <MapPanel {...slot("roster", "Fleet", "top-left")}>
        <FleetRoster
          rows={rows}
          palette={palette}
          following={settings.pinned}
          onFollow={(id) => change(Screen.follow(settings, id))}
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
          onView={(view) => change({ ...settings, view })}
          onDetail={(detail) => change({ ...settings, detail })}
          onPace={(pace) => change({ ...settings, pace })}
          onScope={props.onScope}
        />
      </MapPanel>
      <MapPanel {...slot("legend", "Legend", "bottom-right")}>
        <MapLegend marks={Screen.marks(palette)} />
      </MapPanel>
      <MapPanel {...slot("log", "Log", "bottom-left")}>
        <MapLog lines={LogLines.of(props.events ?? [], dataset)} />
      </MapPanel>
      {props.beams ? (
        <MapBeams
          feed={props.beams}
          desk={desk}
          onDesk={setDesk}
          waiting={palette.waiting}
          still={still}
          onFollow={(ship) => {
            const next = Screen.followBeam(settings, ship);
            if (next) change(next);
          }}
        />
      ) : null}
    </div>
  );
}
