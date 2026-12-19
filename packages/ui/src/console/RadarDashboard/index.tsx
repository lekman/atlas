// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { KeyboardEvent, ReactNode } from "react";

import type { RadarArea } from "../radar-day";
import { SectionHeading } from "../SectionHeading";

/** What the RadarDashboard component draws from, and what it reports. */
export interface RadarDashboardProps {
  /** The area shown now. */
  area: RadarArea;
  /** Called with the area the reader picks. */
  onArea(area: RadarArea): void;
  /** The Day area: the brief, its progress, the stand-up and the wrap. */
  day: ReactNode;
  /** The Meetings area: the calendar. */
  meetings: ReactNode;
  /** The Tickets area: the trackers' tickets. */
  tickets: ReactNode;
  /** The Finance area, or null when no finance pack reached Atlas; its tab is then left out. */
  finance: ReactNode | null;
  /** The system the areas are narrowed to, or null for all. */
  scope?: string | null;
  /** Called when the reader opens the scope picker. */
  onScope?(): void;
}

const NAMES: Record<RadarArea, string> = {
  day: "Day",
  meetings: "Meetings",
  tickets: "Tickets",
  finance: "Finance",
};

/**
 * Radar as the dashboard for the day. Four areas sit behind tabs: Day
 * (the morning brief with its live progress, the stand-up and the evening
 * wrap), Meetings (the calendar as a grid), Tickets (the trackers' tickets
 * by where they stand) and Finance (the Admin pack). The tabs follow the
 * WAI-ARIA tabs pattern, so the arrow keys move between them; the area
 * shown keeps the console's reading width on a phone and spreads into
 * columns on a wide page.
 */
export function RadarDashboard({
  area,
  onArea,
  day,
  meetings,
  tickets,
  finance,
  scope = null,
  onScope,
}: RadarDashboardProps) {
  const areas: RadarArea[] = finance
    ? ["day", "meetings", "tickets", "finance"]
    : ["day", "meetings", "tickets"];
  const panels: Record<RadarArea, ReactNode> = {
    day,
    meetings,
    tickets,
    finance,
  };
  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    const move = keys[event.key];
    if (!move) return;
    const next =
      areas[(areas.indexOf(area) + move + areas.length) % areas.length];
    if (!next) return;
    event.preventDefault();
    onArea(next);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`#radar-tab-${next}`)
      ?.focus();
  };
  return (
    <div className="console-radar-dashboard">
      <SectionHeading
        title="Radar"
        scope={scope}
        {...(onScope ? { onScope } : {})}
      />
      <div
        className="console-radar-tabs"
        role="tablist"
        aria-label="Radar areas"
        onKeyDown={step}
      >
        {areas.map((name) => (
          <button
            key={name}
            id={`radar-tab-${name}`}
            type="button"
            role="tab"
            aria-selected={name === area}
            aria-controls={`radar-panel-${name}`}
            tabIndex={name === area ? 0 : -1}
            onClick={() => onArea(name)}
          >
            {NAMES[name]}
          </button>
        ))}
      </div>
      <div
        id={`radar-panel-${area}`}
        className="console-radar-panel"
        role="tabpanel"
        aria-labelledby={`radar-tab-${area}`}
      >
        {panels[area]}
      </div>
    </div>
  );
}
