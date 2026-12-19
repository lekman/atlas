// biome-ignore-all lint/a11y/useSemanticElements: baseline in architecture.json
import { CalendarDays, type CalendarSpan } from "../radar-day";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** What the RadarCalendarToolbar component draws from, and what it reports. */
export interface RadarCalendarToolbarProps {
  /** The span shown now. */
  span: CalendarSpan;
  /** Called with the span the reader picks. */
  onSpan(span: CalendarSpan): void;
  /** The day shown; in Week, the week it falls in. */
  day: Date;
  /** Called with the day to show instead. */
  onDay(day: Date): void;
  /** The time now, for Today. */
  now: Date;
}

const SPANS = [
  { value: "day" as const, name: "Day" },
  { value: "week" as const, name: "Week" },
];

/**
 * The calendar's controls: Day or Week, then Previous, Today and Next,
 * which step a day or a week, and the days shown in words. Today is
 * pressed while today is in view.
 */
export function RadarCalendarToolbar({
  span,
  onSpan,
  day,
  onDay,
  now,
}: RadarCalendarToolbarProps) {
  const days = CalendarDays.of(day, span);
  const first = days[0] ?? day;
  const last = days[days.length - 1] ?? day;
  const showing = days.some((d) => CalendarDays.sameDay(d, now));
  const unit = span === "week" ? "week" : "day";
  return (
    <div className="console-toolbar console-radar-calendar-toolbar">
      <SegmentedSwitch
        label="Calendar span"
        options={SPANS}
        value={span}
        onChange={onSpan}
      />
      <div role="group" aria-label="Dates shown">
        <button
          type="button"
          className="console-chip"
          onClick={() => onDay(CalendarDays.step(day, span, -1))}
        >
          Previous {unit}
        </button>
        <button
          type="button"
          className="console-chip"
          aria-pressed={showing}
          onClick={() => onDay(now)}
        >
          Today
        </button>
        <button
          type="button"
          className="console-chip"
          onClick={() => onDay(CalendarDays.step(day, span, 1))}
        >
          Next {unit}
        </button>
      </div>
      <p className="console-radar-quiet" aria-live="polite">
        {span === "week"
          ? `${CalendarDays.name(first)} to ${CalendarDays.name(last)}`
          : CalendarDays.name(first)}
      </p>
    </div>
  );
}
