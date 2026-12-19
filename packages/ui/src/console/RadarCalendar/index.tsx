// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { useLayoutEffect, useRef, useState } from "react";

import {
  CalendarGrid,
  type CalendarSpan,
  type RadarMeeting,
} from "../radar-day";
import { RadarCalendarDay } from "../RadarCalendarDay";
import { RadarCalendarToolbar } from "../RadarCalendarToolbar";

/** What the RadarCalendar component draws from, and what it reports. */
export interface RadarCalendarProps {
  /** The meetings to draw. */
  meetings: readonly RadarMeeting[];
  /** The time now, where the now line sits. */
  now: Date;
  /** The day shown; in Week, the week it falls in. */
  day: Date;
  /** Called with the day to show instead, from Previous, Today and Next. */
  onDay(day: Date): void;
  /** One day or the whole week; null follows the calendar's width: Week from 720 px, Day below. */
  span: CalendarSpan | null;
  /** Called with the span the reader picks. */
  onSpan(span: CalendarSpan): void;
  /** The meeting picked, by id, or null. */
  selectedId: string | null;
  /** Called with a meeting the reader picks. */
  onSelect(meeting: RadarMeeting): void;
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/** The width from which the calendar opens on the week. */
const WEEK_FROM = 720;

/**
 * The calendar as a calendar: hour rows, a column per day, each meeting a
 * block as long as it lasts. Overlapping meetings share the width, all-day
 * ones sit above the hours, and a line marks now in today's column. Until
 * the reader picks, it opens on the week where seven columns fit and on
 * the day where they do not, measured on the calendar itself, because the
 * console can be a narrow sidebar on a wide screen. Each all-day meeting
 * is a button too, so its details open like any other's.
 */
export function RadarCalendar({
  meetings,
  now,
  day,
  onDay,
  span,
  onSpan,
  selectedId,
  onSelect,
  clientName,
}: RadarCalendarProps) {
  const box = useRef<HTMLElement>(null);
  const [fits, setFits] = useState<CalendarSpan>("day");
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () =>
      setFits(element.clientWidth >= WEEK_FROM ? "week" : "day");
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  const shown = span ?? fits;
  const days = CalendarGrid.days(day, shown);
  const hours = CalendarGrid.hours(meetings, days);
  const rows = Array.from(
    { length: hours.to - hours.from },
    (_, i) => hours.from + i,
  );
  const columns = {
    gridTemplateColumns: `3.5em repeat(${days.length}, minmax(0, 1fr))`,
  };
  return (
    <section ref={box} className="console-radar-calendar" aria-label="Calendar">
      <RadarCalendarToolbar
        span={shown}
        onSpan={onSpan}
        day={day}
        onDay={onDay}
        now={now}
      />
      <div className="console-radar-grid" style={columns}>
        <span />
        {days.map((d) => (
          <h3
            key={d.toISOString()}
            aria-current={CalendarGrid.sameDay(d, now) ? "date" : undefined}
          >
            {CalendarGrid.dayName(d)}
          </h3>
        ))}
        <span className="console-radar-hour">All day</span>
        {days.map((d) => (
          <ul
            key={d.toISOString()}
            className="console-radar-all-day"
            aria-label={`All day, ${CalendarGrid.dayName(d)}`}
          >
            {meetings
              .filter((m) => m.allDay && m.start <= d && m.end > d)
              .map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-pressed={m.id === selectedId}
                    onClick={() => onSelect(m)}
                  >
                    {m.title}
                  </button>
                </li>
              ))}
          </ul>
        ))}
        <ol
          className="console-radar-hours"
          aria-hidden="true"
          style={{ height: `calc(${rows.length} * var(--radar-hour))` }}
        >
          {rows.map((h) => (
            <li key={h}>{String(h).padStart(2, "0")}:00</li>
          ))}
        </ol>
        {days.map((d) => (
          <RadarCalendarDay
            key={d.toISOString()}
            day={d}
            meetings={meetings}
            now={now}
            hours={hours}
            selectedId={selectedId}
            onSelect={onSelect}
            clientName={clientName}
          />
        ))}
      </div>
    </section>
  );
}
