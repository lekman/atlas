import type { DayStates } from "@atlas/starmap-ui";
import type { RadarMeeting } from "@atlas/ui/console";
import type { CalendarEvent, WorkItem } from "@atlas/ui/sidebar";

/** The prefix of a task database item's ref in the worklist. */
const DATABASE = "db:";

/** What Radar reads from the worklist and the calendars. */
export class RadarInputs {
  /**
   * Each task database item's state now, by task id, from the worklist:
   * "done" for one that is done, otherwise its state. A task the worklist
   * no longer holds is left out, so the brief's order shows it as to do.
   * The worklist is read again on every task change, so the counts follow.
   */
  static states(items: readonly WorkItem[]): DayStates {
    const out: Record<string, string> = {};
    for (const item of items) {
      if (!item.ref?.startsWith(DATABASE)) continue;
      const state = item.done ? "done" : item.state;
      if (state) out[item.ref.slice(DATABASE.length)] = state;
    }
    return out;
  }

  /**
   * The calendars' events as Radar's meetings, each with an id the picked
   * meeting keeps across readings: its client, start and title, and a
   * count when two events share all three.
   */
  static meetings(events: readonly CalendarEvent[]): RadarMeeting[] {
    const seen = new Map<string, number>();
    return events.map((e) => {
      const base = `${e.client}|${e.start.toISOString()}|${e.title}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      return {
        id: count ? `${base}|${count}` : base,
        client: e.client,
        title: e.title,
        start: e.start,
        end: e.end,
        allDay: e.allDay,
        where: e.where ?? null,
        join: e.join ?? null,
        ...(e.who === undefined ? {} : { who: e.who }),
      };
    });
  }
}
