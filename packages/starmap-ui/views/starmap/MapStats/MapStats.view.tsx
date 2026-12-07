import type { StarMapSettings } from "@atlas/starmap";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

import { type DayView, DayWords } from "../day";
import { DayCards } from "../DayCards";
import { Motion } from "../motion";
import { PilotCard } from "../PilotCard";
import { type MapStatsView, StatsWords } from "../stats";
import { StatsPlace, type StatsSpot } from "../stats-place";
import { SystemCard } from "../SystemCard";

/** Props of the map's stats cards. */
export type MapStatsProps = Readonly<{
  /** The stats from the server; with none, nothing shows. */
  stats?: MapStatsView | null;
  /** The map's settings: Show stats, and the system in scope. */
  settings: Pick<StarMapSettings, "showStats" | "scope">;
  /** The systems' names from the map's own data, by client id. */
  names: ReadonlyArray<{ id: string; name: string }>;
  /** Today in Commander's day report; with none, its cards do not show. */
  day?: DayView | null;
  /** The map's data: its open tasks give each task's state now. */
  dataset?: { items: ReadonlyArray<{ id: string; state: string }> };
  /** Called with a client to narrow the map to its system. */
  onScope?(clientId: string): void;
  /** The systems the map can narrow to; a task of any other client cannot be picked. */
  systems?: ReadonlyArray<{ id: string }>;
}>;

/** The cards' spot, kept as the map changes size; the panels play no part, so opening one never moves the cards. */
function useSpot(stack: RefObject<HTMLElement | null>): StatsSpot | null {
  const [spot, setSpot] = useState<StatsSpot | null>(null);
  useLayoutEffect(() => {
    const map = stack.current?.parentElement;
    if (!map) return;
    const measure = () =>
      setSpot(
        StatsPlace.spot({ width: map.clientWidth, height: map.clientHeight }),
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(map);
    return () => watch.disconnect();
  }, [stack]);
  return spot;
}

/** The cards, placed; only mounted with stats or a day to show. */
function StatsStack({
  stats,
  settings,
  names,
  day,
  dataset,
  onScope,
  systems = [],
}: MapStatsProps) {
  const stack = useRef<HTMLDivElement>(null);
  const spot = useSpot(stack);
  const [expanded, setExpanded] = useState(false);
  const system = stats ? StatsWords.system(stats, settings.scope) : null;
  const name = names.find((s) => s.id === settings.scope)?.name ?? null;
  // Anchored to the map's top centre, not placed between the panels, so
  // the cards keep their place whatever opens or closes around them.
  return (
    <div
      ref={stack}
      className="starmap-stats"
      style={{
        position: "absolute",
        top: spot?.top ?? 12,
        left: "50%",
        translate: "-50% 0",
        visibility: spot ? "visible" : "hidden",
        display: "grid",
        gap: 10,
        width: "min(280px, calc(100% - 24px))",
        maxHeight: spot?.maxHeight,
        overflowY: "auto",
      }}
    >
      {stats ? (
        <PilotCard
          pilot={stats.pilot}
          expanded={expanded}
          onExpand={setExpanded}
          still={Motion.reduced()}
        />
      ) : null}
      {day ? (
        <DayCards
          day={day}
          states={
            dataset
              ? DayWords.states(
                  dataset.items,
                  day.brief?.planned.map((t) => t.id) ?? [],
                )
              : {}
          }
          canScope={(id) => systems.some((system) => system.id === id)}
          clientName={(id) => names.find((s) => s.id === id)?.name ?? id}
          onScope={(id) => onScope?.(id)}
        />
      ) : null}
      {system && name ? <SystemCard name={name} system={system} /> : null}
    </div>
  );
}

/**
 * The stats cards at the top centre: the pilot card, and under it the card
 * of the system in scope. They are anchored to the map's top centre and
 * never move when a panel opens or closes; the panels open around them,
 * and on a narrow map a panel draws over them. Beams and the legend sit at
 * the bottom. Under the pilot card, the day report's buttons open its
 * cards. Nothing shows without stats or a day, or with Show stats off.
 */
export function MapStats(props: MapStatsProps) {
  if (!(props.stats || props.day) || !props.settings.showStats) return null;
  return <StatsStack {...props} />;
}
