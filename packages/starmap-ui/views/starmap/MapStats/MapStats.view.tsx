import type { StarMapSettings } from "@atlas/starmap";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

import { Motion } from "../motion";
import { PilotCard } from "../PilotCard";
import { type MapStatsView, StatsWords } from "../stats";
import { StatsPlace, type StatsSide, type StatsSpot } from "../stats-place";
import { SystemCard } from "../SystemCard";

/** Props of the map's stats cards. */
export type MapStatsProps = Readonly<{
  /** The stats from the server; with none, nothing shows. */
  stats?: MapStatsView | null;
  /** The map's settings, with the system in scope: Show stats, and which panels are collapsed. */
  settings: Pick<StarMapSettings, "showStats" | "scope" | "collapsed">;
  /** The systems' names from the map's own data, by client id. */
  names: ReadonlyArray<{ id: string; name: string }>;
}>;

/** One top panel, found by the class its MapPanel carries, as the stats see it. */
const side = (map: HTMLElement, id: string, open: boolean): StatsSide => {
  const box = map.querySelector<HTMLElement>(`.starmap-panel-${id}`);
  return {
    open,
    width: box?.offsetWidth ?? 0,
    height: box?.offsetHeight ?? 0,
  };
};

/** The cards' spot, kept as the map and its two top panels change size. */
function useSpot(
  stack: RefObject<HTMLElement | null>,
  collapsed: readonly string[],
): StatsSpot | null {
  const [spot, setSpot] = useState<StatsSpot | null>(null);
  const roster = !collapsed.includes("roster");
  const controls = !collapsed.includes("controls");
  useLayoutEffect(() => {
    const map = stack.current?.parentElement;
    if (!map) return;
    const measure = () =>
      setSpot(
        StatsPlace.spot(
          { width: map.clientWidth, height: map.clientHeight },
          side(map, "roster", roster),
          side(map, "controls", controls),
        ),
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(map);
    for (const box of map.querySelectorAll(
      ".starmap-panel-roster, .starmap-panel-controls",
    ))
      watch.observe(box);
    return () => watch.disconnect();
  }, [stack, roster, controls]);
  return spot;
}

/** The two cards, placed; only mounted with stats to show. */
function StatsStack({
  stats,
  settings,
  names,
}: MapStatsProps & { stats: MapStatsView }) {
  const stack = useRef<HTMLDivElement>(null);
  const spot = useSpot(stack, settings.collapsed);
  const [expanded, setExpanded] = useState(false);
  const system = StatsWords.system(stats, settings.scope);
  const name = names.find((s) => s.id === settings.scope)?.name ?? null;
  const { maxHeight, ...place } = spot ?? { top: 12, left: 12, right: 12 };
  // The outer box spans the gap and lets clicks through to the map; the
  // column inside takes clicks and scrolls when the map is too short.
  return (
    <div
      ref={stack}
      style={{
        position: "absolute",
        ...place,
        visibility: spot ? "visible" : "hidden",
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        className="starmap-stats"
        style={{
          display: "grid",
          gap: 10,
          width: "min(280px, 100%)",
          maxHeight,
          overflowY: "auto",
          pointerEvents: "auto",
        }}
      >
        <PilotCard
          pilot={stats.pilot}
          expanded={expanded}
          onExpand={setExpanded}
          still={Motion.reduced()}
        />
        {system && name ? <SystemCard name={name} system={system} /> : null}
      </div>
    </div>
  );
}

/**
 * The stats cards at the top centre: the pilot card, and under it the card
 * of the system in scope. They keep between the Fleet panel and the
 * controls, or below them when the map is too narrow, so they never cover
 * either; Beams and the legend sit at the bottom. Nothing shows without
 * stats, or with Show stats off.
 */
export function MapStats(props: MapStatsProps) {
  const { stats } = props;
  if (!stats || !props.settings.showStats) return null;
  return <StatsStack {...props} stats={stats} />;
}
