import type { Dataset } from "@atlas/core";
import { Settings } from "@atlas/starmap";
import { StarMapDesigns, StarMapView } from "@atlas/starmap-ui";
import { astronomer } from "@atlas/worlds";
import { useContext, useMemo } from "react";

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
  /** Narrows the console to a system. */
  onScope(system: string): void;
  /** Opens an agent in Agents. */
  onOpenAgent(agentId: string): void;
  /** Opens a task in Missions, by its worklist ref. */
  onOpenTask(ref: string): void;
}

/**
 * The Map: the Star Map of every system, its workstreams as planets, its
 * tasks as rocks and its agents as ships, in 3D on Atlas's live data. It
 * stays inside the system the console is narrowed to. Clicking a ship
 * opens that agent. The renderer comes from the app, through StarMapScenes.
 */
export function MapView({
  dataset,
  note = null,
  systemOf,
  scope,
  onOpenAgent,
}: MapViewProps) {
  const scopedClient =
    dataset?.clients.find((c) => systemOf(c.id) === scope)?.id ?? null;
  // The config names clients by the page's key; the Star Map knows Atlas's client ids.
  const fixed = useContext(StarMapDesigns);
  const designs = useMemo(() => {
    const byClient = Object.fromEntries(
      (dataset?.clients ?? []).flatMap((c) => {
        const design = fixed[systemOf(c.id) ?? ""];
        return design ? [[c.id, design]] : [];
      }),
    );
    return { ...fixed, ...byClient };
  }, [dataset, fixed, systemOf]);
  const settings = useMemo(
    () => ({ ...Settings.defaults(), scope: scopedClient }),
    [scopedClient],
  );
  if (!dataset)
    return (
      <div className="console-map">
        <p className="console-empty">{note ?? "Reading the map…"}</p>
      </div>
    );
  return (
    <div className="console-map">
      {note ? (
        <p className="console-note" role="status">
          {note}
        </p>
      ) : null}
      <StarMapDesigns.Provider value={designs}>
        <StarMapView
          dataset={dataset}
          palette={astronomer.palette.status}
          settings={settings}
          onPick={onOpenAgent}
        />
      </StarMapDesigns.Provider>
    </div>
  );
}
