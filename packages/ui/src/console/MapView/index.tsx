import type { Dataset } from "@atlas/core";
import {
  type MapEvent,
  type DayView,
  type MapStatsView,
  StarMapCompanies,
  StarMapScreen,
} from "@atlas/starmap-ui";
import { astronomer } from "@atlas/worlds";
import { useCallback, useContext, useMemo, useState } from "react";

import type { WaitingItem } from "../../sidebar/waiting/model";
import type { HerdrAskForm } from "../herdr-ask-form";
import { MapBeamRows, type MapBeamSource } from "../map-beams";
import { MapForms } from "../map-forms";

/** Props of the console's Map. */
export interface MapViewProps {
  /** The map's data from Atlas, or null before the host answered. */
  dataset: Dataset | null;
  /** Why the map is missing or old, in words. */
  note?: string | null;
  /** The page's system key for an Atlas client id, or null when it has none. */
  systemOf(clientId: string): string | null;
  /** The system the console is narrowed to, by the page's key. */
  scope: string | null;
  systemName(system: string): string;
  /** Narrows the console to a system, by the page's key, or to every system with null. */
  onScope(system: string | null): void;
  /** Opens an agent in Agents. */
  onOpenAgent(agentId: string): void;
  /** Opens a task in Missions, by its worklist ref. */
  onOpenTask(ref: string): void;
  /** Atlas's events as they arrive, oldest first: beams on the map, and the log's lines. */
  events?: readonly MapEvent[];
  /** The asks agents wait on, with Beam's own answer calls, for the Beams panel. */
  beams?: MapBeamSource;
  /** The answer form of an ask's terminal, a question or a permission prompt, or null for the answer box. */
  formOf?(item: WaitingItem): HerdrAskForm | null;
  /** The figures for the stats cards at the top of the map; without them, or with null, there are none. */
  stats?: MapStatsView | null;
  /** Today in Commander's day report, for its cards under the pilot card; null for none. */
  day?: DayView | null;
}

/** Shown when this browser cannot draw the 3D map. */
const UNAVAILABLE =
  "The 3D map needs WebGL, which this browser or device has turned off. The other sections work as usual.";

/**
 * The Map: the Star Map of every system, its workstreams as planets, its
 * tasks as rocks and its agents as ships, in 3D on Atlas's live data. It
 * stays inside the system the console is narrowed to, and its panels
 * narrow the console too. Clicking a ship opens that agent, or its beam
 * when it asks something, answered with the answer form Beam and the
 * Terminal view use. The renderer comes from the app, through StarMapScenes.
 */
export function MapView({
  dataset,
  note = null,
  systemOf,
  scope,
  onScope,
  onOpenAgent,
  beams,
  formOf,
  events,
  stats,
  day,
}: MapViewProps) {
  // With no system picked, the whole galaxy is in scope.
  const scopedClient = scope
    ? (dataset?.clients.find((c) => systemOf(c.id) === scope)?.id ?? null)
    : null;
  // Only clients the console knows as systems can be picked; a pick never widens to every system.
  const systems = useMemo(
    () =>
      (dataset?.clients ?? [])
        .filter((c) => systemOf(c.id) !== null)
        .map((c) => ({ id: c.id, name: c.name })),
    [dataset, systemOf],
  );
  const feed = useMemo(
    () =>
      beams && dataset
        ? MapForms.feed(MapBeamRows.feed(beams, dataset), beams, formOf)
        : undefined,
    [beams, dataset, formOf],
  );
  const [unavailable, setUnavailable] = useState(false);
  const markUnavailable = useCallback(() => setUnavailable(true), []);
  // Companies are named by page key; the map needs client ids.
  const ownKeys = useContext(StarMapCompanies);
  const companies = useMemo(
    () =>
      (dataset?.clients ?? [])
        .filter(
          (c) =>
            ownKeys.includes(c.id) || ownKeys.includes(systemOf(c.id) ?? ""),
        )
        .map((c) => c.id),
    [dataset, ownKeys, systemOf],
  );
  if (!dataset || unavailable)
    return (
      <div className="console-map">
        <p className="console-empty">
          {unavailable ? UNAVAILABLE : (note ?? "Reading the map…")}
        </p>
      </div>
    );
  return (
    <div className="console-map">
      {note ? (
        <p
          className="console-note"
          role="status"
          style={{
            position: "absolute",
            top: 12,
            left: 16,
            right: 16,
            zIndex: 1,
          }}
        >
          {note}
        </p>
      ) : null}
      <StarMapCompanies.Provider value={companies}>
        <StarMapScreen
          dataset={dataset}
          palette={astronomer.palette.status}
          statusNames={astronomer.statusNames}
          scope={scopedClient}
          systems={systems}
          onScope={(clientId) =>
            onScope(clientId ? (systemOf(clientId) ?? scope) : null)
          }
          onOpenAgent={onOpenAgent}
          onUnavailable={markUnavailable}
          beams={feed}
          events={events}
          stats={stats}
          day={day}
        />
      </StarMapCompanies.Provider>
    </div>
  );
}
