import type { StarMapSettings } from "@atlas/starmap";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

import { MapPill } from "../MapPill";
import { Motion } from "../motion";
import { PilotCard } from "../PilotCard";
import { SystemCard } from "../SystemCard";
import { type MapStatsView, StatsWords } from "../stats";
import {
  type StatsMap,
  StatsPlace,
  type StatsRoom,
  type StatsSpot,
} from "../stats-place";

/** Props of the map's XP window. */
export type MapStatsProps = Readonly<{
  /** The stats from the server; with none, nothing shows. */
  stats?: MapStatsView | null;
  /** The map's settings: Show stats, the XP window's state, and the system in scope. */
  settings: Pick<StarMapSettings, "showStats" | "statsWindow" | "scope">;
  /** The systems' names from the map's own data, by client id. */
  names: ReadonlyArray<{ id: string; name: string }>;
  /** What else is open around the bottom right corner; nothing, unless given. */
  room?: StatsRoom;
  /** Called with the reader's choice when the window collapses or opens. */
  onWindow?(open: boolean): void;
}>;

/** The map's size, kept as it changes. */
function useMapSize(stack: RefObject<HTMLElement | null>): StatsMap | null {
  const [size, setSize] = useState<StatsMap | null>(null);
  useLayoutEffect(() => {
    const map = stack.current?.parentElement;
    if (!map) return;
    const measure = () =>
      setSize({ width: map.clientWidth, height: map.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(map);
    return () => watch.disconnect();
  }, [stack]);
  return size;
}

const NOTHING_OPEN: StatsRoom = { controlsOpen: false, beamsOpen: false };

/** The open window: the pilot card, and the system's card under it. */
function OpenWindow({
  stats,
  settings,
  names,
  spot,
  onHide,
}: Pick<MapStatsProps, "settings" | "names"> & {
  stats: MapStatsView;
  spot: StatsSpot;
  onHide?(): void;
}) {
  const [expanded, setExpanded] = useState(false);
  const system = StatsWords.system(stats, settings.scope);
  const name = names.find((s) => s.id === settings.scope)?.name ?? null;
  return (
    <div
      className="starmap-stats"
      style={{
        position: "absolute",
        bottom: spot.bottom,
        right: 12,
        display: "grid",
        gap: 10,
        width: "min(280px, calc(100% - 24px))",
        maxHeight: spot.maxHeight,
        overflowY: "auto",
      }}
    >
      <PilotCard
        pilot={stats.pilot}
        expanded={expanded}
        onExpand={setExpanded}
        still={Motion.reduced()}
        onHide={onHide}
      />
      {system && name ? <SystemCard name={name} system={system} /> : null}
    </div>
  );
}

/** The window or its pill, placed; only mounted with stats to show. */
function StatsWindow(props: MapStatsProps & { stats: MapStatsView }) {
  const { stats, settings, room = NOTHING_OPEN, onWindow } = props;
  const anchor = useRef<HTMLDivElement>(null);
  const size = useMapSize(anchor);
  const spot = size ? StatsPlace.spot(size, room) : null;
  // Left to the map's size, the window starts collapsed on a phone.
  const collapsed =
    settings.statsWindow === "collapsed" ||
    (settings.statsWindow === "auto" &&
      size !== null &&
      StatsPlace.small(size));
  const pill = (
    <MapPill
      label={`Level ${stats.pilot.level}`}
      place={{ bottom: 12, right: 12 }}
      still={Motion.reduced()}
      onOpen={() => onWindow?.(true)}
    />
  );
  const open = (shown: StatsSpot) => (
    <OpenWindow
      {...props}
      spot={shown}
      onHide={onWindow ? () => onWindow(false) : undefined}
    />
  );
  return (
    <>
      <div ref={anchor} hidden />
      {spot?.shown ? (collapsed ? pill : open(spot)) : null}
    </>
  );
}

/**
 * The XP window at the map's bottom right: the pilot card, and under it
 * the card of the system in scope. It collapses to a pill that shows the
 * level, in the style of the panels' pills, and opens again from it. The
 * reader's choice is kept on the device; left alone, the window starts
 * collapsed on a small map such as a phone's. It keeps clear of Controls
 * above it and Beams beside it, and scrolls when the details open on a
 * short map. Nothing shows without stats, or with Show stats off.
 */
export function MapStats(props: MapStatsProps) {
  if (!props.stats || !props.settings.showStats) return null;
  return <StatsWindow {...props} stats={props.stats} />;
}
