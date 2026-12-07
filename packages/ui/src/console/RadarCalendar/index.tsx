import {
  CalendarGrid,
  type CalendarSpan,
  type RadarMeeting,
} from "../radar-day";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** What the RadarCalendar component draws from, and what it reports. */
export interface RadarCalendarProps {
  /** The meetings to draw. */
  meetings: readonly RadarMeeting[];
  /** The time now: the day shown, and where the now line sits. */
  now: Date;
  /** One day or the working week. */
  span: CalendarSpan;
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

/**
 * The calendar as a calendar: hour rows, a column per day, each meeting a
 * block as long as it lasts. Overlapping meetings share the width, all-day
 * ones sit above the hours, and a line marks now in today's column.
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
  const days = CalendarGrid.days(now, span);
  const hours = CalendarGrid.hours(meetings);
  const rows = Array.from(
    { length: hours.to - hours.from },
    (_, i) => hours.from + i,
  );
  const nowAt = CalendarGrid.nowAt(now, hours);
  const columns = {
    gridTemplateColumns: `3.5em repeat(${days.length}, minmax(0, 1fr))`,
  };
  return (
    <section className="console-radar-calendar" aria-label="Calendar">
      <div className="console-toolbar">
        <SegmentedSwitch
          label="Calendar span"
          options={SPANS}
          value={span}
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
          <ol
            key={d.toISOString()}
            className="console-radar-day-column"
            aria-label={`Meetings, ${CalendarGrid.dayName(d)}`}
            style={{ height: `calc(${rows.length} * var(--radar-hour))` }}
          >
            {CalendarGrid.sameDay(d, now) && nowAt !== null ? (
              <li
                className="console-radar-now"
                aria-label={`Now, ${CalendarGrid.time(now)}`}
                style={{ top: `${nowAt}%` }}
              />
            ) : null}
            {CalendarGrid.place(meetings, d, hours).map((p) => (
              <li
                key={p.meeting.id}
                style={{
                  top: `${p.top}%`,
                  height: `${p.height}%`,
                  left: `${(p.lane / p.lanes) * 100}%`,
                  width: `${100 / p.lanes}%`,
                }}
              >
                <button
                  type="button"
                  aria-pressed={p.meeting.id === selectedId}
                  data-ended={p.meeting.end <= now || undefined}
                  onClick={() => onSelect(p.meeting)}
                >
                  <span className="console-radar-time">
                    {CalendarGrid.time(p.meeting.start)}
                  </span>{" "}
                  {p.meeting.title}
                  <span className="console-radar-quiet">
                    {" "}
                    · {clientName(p.meeting.client)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        ))}
      </div>
    </section>
  );
}
