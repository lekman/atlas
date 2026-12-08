import { CalendarGrid, type RadarMeeting } from "../radar-day";

/** What the RadarCalendarDay component draws from, and what it reports. */
export interface RadarCalendarDayProps {
  /** The day the column shows, at midnight. */
  day: Date;
  /** The meetings to place; only the day's timed ones show. */
  meetings: readonly RadarMeeting[];
  /** The time now, for the now line and the meetings that have ended. */
  now: Date;
  /** The first and last hour the grid shows. */
  hours: { from: number; to: number };
  /** The meeting picked, by id, or null. */
  selectedId: string | null;
  /** Called with a meeting the reader picks. */
  onSelect(meeting: RadarMeeting): void;
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/**
 * One day's column of the calendar: each meeting a block as long as it
 * lasts, overlapping ones side by side in lanes, and in today's column a
 * line at the time now. A meeting that has ended has a dashed edge, so it
 * stays readable rather than faded. A short meeting's block is half an
 * hour tall and holds one line; one that runs past midnight shows on both
 * days.
 */
export function RadarCalendarDay({
  day,
  meetings,
  now,
  hours,
  selectedId,
  onSelect,
  clientName,
}: RadarCalendarDayProps) {
  const nowAt = CalendarGrid.sameDay(day, now)
    ? CalendarGrid.nowAt(now, hours)
    : null;
  return (
    <ol
      className="console-radar-day-column"
      aria-label={`Meetings, ${CalendarGrid.dayName(day)}`}
      style={{ height: `calc(${hours.to - hours.from} * var(--radar-hour))` }}
    >
      {nowAt !== null ? (
        <li
          className="console-radar-now"
          aria-label={`Now, ${CalendarGrid.time(now)}`}
          style={{ top: `${nowAt}%` }}
        />
      ) : null}
      {CalendarGrid.place(meetings, day, hours).map((p) => (
        <li
          key={p.meeting.id}
          data-short={p.short || undefined}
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
  );
}
