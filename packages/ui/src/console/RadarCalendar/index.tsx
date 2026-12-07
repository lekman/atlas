import { useLayoutEffect, useRef, useState } from "react";

import {
  CalendarGrid,
  type CalendarSpan,
  type RadarMeeting,
} from "../radar-day";
import { RadarCalendarDay } from "../RadarCalendarDay";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** What the RadarCalendar component draws from, and what it reports. */
export interface RadarCalendarProps {
  /** The meetings to draw. */
  meetings: readonly RadarMeeting[];
  /** The time now: the day shown, and where the now line sits. */
  now: Date;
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

const SPANS = [
  { value: "day" as const, name: "Day" },
  { value: "week" as const, name: "Week" },
];

/** The width from which the calendar opens on the week. */
const WEEK_FROM = 720;

/**
 * The calendar as a calendar: hour rows, a column per day, each meeting a
 * block as long as it lasts. Overlapping meetings share the width, all-day
 * ones sit above the hours, and a line marks now in today's column. Until
 * the reader picks, it opens on the week where seven columns fit and on
 * the day where they do not, measured on the calendar itself, because the
 * console can be a narrow sidebar on a wide screen.
 */
export function RadarCalendar({
  meetings,
  now,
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
  const days = CalendarGrid.days(now, shown);
  const hours = CalendarGrid.hours(meetings);
  const rows = Array.from(
    { length: hours.to - hours.from },
    (_, i) => hours.from + i,
  );
  const columns = {
    gridTemplateColumns: `3.5em repeat(${days.length}, minmax(0, 1fr))`,
  };
  return (
    <section ref={box} className="console-radar-calendar" aria-label="Calendar">
      <div className="console-toolbar">
        <SegmentedSwitch
          label="Calendar span"
          options={SPANS}
          value={shown}
          onChange={onSpan}
        />
      </div>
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
                <li key={m.id}>{m.title}</li>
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
