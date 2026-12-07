import type { AgentStatus, Dataset } from "@atlas/core";
import type { StatusPalette } from "@atlas/starmap-scene";

import type { BeamFeed } from "../beams";
import type { DayView } from "../day";
import type { MapStatsView } from "../stats";
import type { MapEvent } from "../StarMapView";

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
  /** Atlas's events as they arrive, oldest first: drawn as beams on the map. */
  events?: readonly MapEvent[];
  /** The reader's and each system's stats, for the cards at the top centre; without it, or with null, there are none. */
  stats?: MapStatsView | null;
  /** Today in Commander's day report, for its cards under the pilot card; without it, or with null, there are none. */
  day?: DayView | null;
}>;
