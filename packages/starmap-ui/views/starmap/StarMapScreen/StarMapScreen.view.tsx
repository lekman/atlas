import type { AgentStatus, Dataset } from "@atlas/core";
import type { StarMapSettings } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import { useContext, useMemo, useState } from "react";

import { BeamDesk } from "../beam-desk";
import type { BeamFeed } from "../beams";
import { StarMapSettingsStore } from "../designs";
import { FleetRoster } from "../FleetRoster";
import { MapControls } from "../MapControls";
import { MapBeams } from "../MapBeams";
import { MapLegend } from "../MapLegend";
import { MapPanel } from "../MapPanel";
import type { FrameReading } from "../meter";
import { Motion } from "../motion";
import { Roster } from "../roster";
import { Screen } from "../screen";
import { StarMapView } from "../StarMapView";

/** Props of the Star Map screen. */
export type StarMapScreenProps = Readonly<{
  dataset: Dataset;
  palette: StatusPalette;
  /** The world's words for each status, for the roster. */
  statusNames: Readonly<Record<AgentStatus, string>>;
  /** The system the console is narrowed to, by client id, or null. */
  scope: string | null;
  /** The systems the reader may narrow to, by client id; the console names only those it knows. */
  systems: ReadonlyArray<{ id: string; name: string }>;
  /** Called to narrow to a system, or null for every system. */
  onScope(clientId: string | null): void;
  /** Called with a ship clicked on the map that has no open beam. */
  onOpenAgent(id: string): void;
  /** The questions agents ask the reader, and how to answer them; without it there is no Beams panel. */
  beams?: BeamFeed;
  /** Called when no renderer can draw here. */
  onUnavailable?(): void;
}>;

const narrow = () => (globalThis.innerWidth ?? 1024) < 640;

/**
 * The Star Map with its panels: the fleet roster top left, the controls top
 * right, the legend bottom right and Beams bottom centre, each collapsing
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
  const panel = {
    still: Motion.reduced(),
    onToggle: (id: StarMapSettings["collapsed"][number]) =>
      change(Screen.toggle(settings, id)),
  };
  const shut = (id: StarMapSettings["collapsed"][number]) =>
    settings.collapsed.includes(id);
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
      />
      <MapPanel
        id="roster"
        label="Fleet"
        corner="top-left"
        collapsed={shut("roster")}
        {...panel}
      >
        <FleetRoster
          rows={rows}
          palette={palette}
          following={settings.pinned}
          onFollow={(id) => change(Screen.follow(settings, id))}
        />
      </MapPanel>
      <MapPanel
        id="controls"
        label="Controls"
        corner="top-right"
        collapsed={shut("controls")}
        {...panel}
      >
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
      <MapPanel
        id="legend"
        label="Legend"
        corner="bottom-right"
        collapsed={shut("legend")}
        {...panel}
      >
        <MapLegend marks={Screen.marks(palette)} />
      </MapPanel>
      {props.beams ? (
        <MapBeams
          feed={props.beams}
          desk={desk}
          onDesk={setDesk}
          waiting={palette.waiting}
          still={panel.still}
          onFollow={(ship) => {
            const next = Screen.followBeam(settings, ship);
            if (next) change(next);
          }}
        />
      ) : null}
    </div>
  );
}
