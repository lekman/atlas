import type { RadarTicket } from "../radar";
import { ticketTone } from "../TaskDetail";

/** A lane of the ticket board. */
export type LaneName = "waiting" | "moving" | "blocked" | "done";

/** One lane of tickets, with its heading. */
export interface TicketLane {
  lane: LaneName;
  heading: string;
  tickets: RadarTicket[];
}

const lanes: ReadonlyArray<{ lane: LaneName; heading: string }> = [
  { lane: "waiting", heading: "Not started" },
  { lane: "moving", heading: "In progress" },
  { lane: "blocked", heading: "Blocked" },
  { lane: "done", heading: "Done" },
];

/** A ticket's lane from its status; monday.com's "Working on it" is in progress. */
const laneOf = (status: string | null): LaneName =>
  /working/i.test(status ?? "") ? "moving" : ticketTone(status ?? "");

/** The trackers' tickets as lanes by where they stand. */
export class TicketLanes {
  /** Every lane in a fixed order, newest change first in each; a ticket with no status waits. */
  static of(tickets: readonly RadarTicket[]): TicketLane[] {
    const newest = (a: RadarTicket, b: RadarTicket) =>
      (b.updated ?? "").localeCompare(a.updated ?? "");
    return lanes.map(({ lane, heading }) => ({
      lane,
      heading,
      tickets: tickets.filter((t) => laneOf(t.status) === lane).sort(newest),
    }));
  }

  /** How many tickets each tracker has, for the line under the heading. */
  static perSystem(tickets: readonly RadarTicket[]): string {
    const counts = new Map<string, number>();
    for (const t of tickets)
      counts.set(t.system, (counts.get(t.system) ?? 0) + 1);
    const names: Record<string, string> = {
      jira: "Jira",
      monday: "monday.com",
      github: "GitHub",
    };
    return [...counts]
      .map(([system, n]) => `${names[system] ?? system} ${n}`)
      .join(" · ");
  }
}
