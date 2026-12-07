import { CalendarGrid, type RadarMeeting } from "../radar-day";

/** What the RadarMeetingDetail component draws from, and what it reports. */
export interface RadarMeetingDetailProps {
  /** The meeting picked on the calendar. */
  meeting: RadarMeeting;
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/**
 * One meeting's details under the calendar: when, for whom, where and how
 * many are invited, and a Join link when the meeting has one. Only a link
 * that starts with https:// is offered.
 */
export function RadarMeetingDetail({
  meeting,
  clientName,
}: RadarMeetingDetailProps) {
  const day = meeting.start.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const when = meeting.allDay
    ? `${day}, all day`
    : `${day}, ${CalendarGrid.time(meeting.start)}–${CalendarGrid.time(meeting.end)}`;
  const join = meeting.join?.startsWith("https://") ? meeting.join : null;
  return (
    <section className="console-radar-card" aria-labelledby="radar-meeting">
      <h2 id="radar-meeting">{meeting.title}</h2>
      <dl className="console-radar-facts">
        <div>
          <dt>When</dt>
          <dd>{when}</dd>
        </div>
        <div>
          <dt>Client</dt>
          <dd>{clientName(meeting.client)}</dd>
        </div>
        {meeting.where ? (
          <div>
            <dt>Where</dt>
            <dd>{meeting.where}</dd>
          </div>
        ) : null}
        {meeting.who ? (
          <div>
            <dt>Invited</dt>
            <dd>{meeting.who} people</dd>
          </div>
        ) : null}
      </dl>
      {join ? (
        <a
          className="console-chip"
          href={join}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join
        </a>
      ) : null}
    </section>
  );
}
