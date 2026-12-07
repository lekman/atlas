import { useState } from "react";

import { type DayStates, type DayView } from "../day";
import { DaysHaulCard } from "../DaysHaulCard";
import { StandupCard } from "../StandupCard";
import { TodayCard } from "../TodayCard";

/** Props of the day report's cards. */
export type DayCardsProps = Readonly<{
  /** Today in Commander's day report. */
  day: DayView;
  /** Each task's state now, by id. */
  states: DayStates;
  /** A client's name, by its id. */
  clientName(clientId: string): string;
  /** Called with a task's client when a task in Today is picked, to show its system. */
  onScope(clientId: string): void;
  /** Whether the map can narrow to a client's system; without it, every client can. */
  canScope?(clientId: string): boolean;
}>;

type Card = "today" | "standup" | "haul";

const choice = (pressed: boolean) =>
  ({
    minHeight: 24,
    padding: "0 8px",
    font: "400 11px/1 var(--hud-face)",
    letterSpacing: "var(--hud-tracking)",
    textTransform: "uppercase",
    color: "var(--hud-text)",
    background: pressed ? "var(--hud-selected)" : "var(--hud-panel)",
    border: "var(--hud-stroke-width) solid var(--hud-hairline)",
    borderRadius: 0,
    cursor: "pointer",
  }) as const;

/**
 * The day report under the pilot card: a row of plain buttons, Today,
 * Stand-up and Day's haul, one for each part the day has, and the card of
 * the one pressed. One card shows at a time and none at first, so a long
 * order never pushes the map aside. Pressing the open one closes it.
 */
export function DayCards({
  day,
  states,
  clientName,
  onScope,
  canScope = () => true,
}: DayCardsProps) {
  const [open, setOpen] = useState<Card | null>(null);
  const parts: { card: Card; label: string; shown: boolean }[] = [
    { card: "today", label: "Today", shown: Boolean(day.brief) },
    { card: "standup", label: "Stand-up", shown: Boolean(day.standup) },
    { card: "haul", label: "Day's haul", shown: Boolean(day.wrap) },
  ];
  const shown = parts.filter((p) => p.shown);
  if (!shown.length) return null;
  return (
    <div style={{ display: "grid", gap: 8, pointerEvents: "auto" }}>
      <div
        role="group"
        aria-label="Day report"
        style={{ display: "flex", gap: 6 }}
      >
        {shown.map((p) => (
          <button
            key={p.card}
            type="button"
            aria-pressed={open === p.card}
            onClick={() => setOpen(open === p.card ? null : p.card)}
            style={choice(open === p.card)}
          >
            {p.label}
          </button>
        ))}
      </div>
      {open === "today" && day.brief ? (
        <TodayCard
          brief={day.brief}
          states={states}
          clientName={clientName}
          canSelect={canScope}
          onSelect={(id) => {
            const task = day.brief?.planned.find((t) => t.id === id);
            if (task) onScope(task.clientId);
          }}
        />
      ) : null}
      {open === "standup" && day.standup ? (
        <StandupCard standup={day.standup} />
      ) : null}
      {open === "haul" && day.wrap ? (
        <DaysHaulCard wrap={day.wrap} clientName={clientName} />
      ) : null}
    </div>
  );
}
