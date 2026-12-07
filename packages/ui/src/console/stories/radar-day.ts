/**
 * Invented data for the redesigned Radar's stories: a week of meetings,
 * the trackers' tickets, the day report for the sample clients, and a
 * finance pack. Every name, amount, meeting and ticket here is made up.
 * See .claude/rules/client-content.md.
 */
import { SampleCommanderDay } from "@atlas/fixtures";
import type { DayStates, DayView } from "@atlas/starmap-ui";

import type { RadarTicket } from "../radar";
import type { RadarMeeting } from "../radar-day";
import { exampleClients, STORY_NOW } from "../../sidebar/stories/examples";

export { STORY_NOW };
export { storyFinance } from "./radar-finance";

/** The story day, as YYYY-MM-DD. */
export const STORY_DATE = "2026-03-12";

/** The morning: the brief and the stand-up. */
export const storyMorning: DayView = SampleCommanderDay.morning(STORY_DATE);

/** The evening: the morning with the wrap. */
export const storyEvening: DayView = SampleCommanderDay.evening(STORY_DATE);

/** Mid-morning: the cut-over is done and the webhooks are under way. */
export const storyStates: DayStates = {
  "cut-over": "done",
  webhooks: "doing",
  "tls-slice-two": "todo",
  "device-kpis": "todo",
};

/** A sample client's name, by its key. */
export const storyClientName = (key: string) =>
  exampleClients.find((c) => c.key === key)?.name ?? key;

/** The sample clients' keys, in the order the console lists them. */
export const storyClientOrder = exampleClients.map((c) => c.key);

const on = (day: number, h: number, m: number) => {
  const d = new Date(STORY_NOW);
  d.setDate(d.getDate() + day);
  d.setHours(h, m, 0, 0);
  return d;
};

const meeting = (
  id: string,
  client: string,
  title: string,
  day: number,
  from: [number, number],
  to: [number, number],
  extra: Partial<RadarMeeting> = {},
): RadarMeeting => ({
  id,
  client,
  title,
  start: on(day, ...from),
  end: on(day, ...to),
  allDay: false,
  ...extra,
});

/** The story week, Monday 9 to Friday 13 March, with today on Thursday. */
export const storyMeetings: RadarMeeting[] = [
  meeting("m1", "halcyon", "Cut-over planning", -3, [9, 0], [10, 0], {
    who: 5,
  }),
  meeting("m2", "kestrel", "Partner API review", -3, [14, 0], [15, 0], {
    who: 3,
  }),
  meeting(
    "m3",
    "meridian",
    "Access review with security",
    -2,
    [10, 0],
    [11, 30],
    { where: "Meridian HQ, room 4", who: 4 },
  ),
  meeting("m4", "larchwood", "Device data walkthrough", -1, [13, 0], [14, 0], {
    who: 6,
  }),
  meeting("m5", "kestrel", "Depot stand-up", 0, [9, 30], [9, 45], {
    join: "https://meet.example/kf",
    who: 6,
  }),
  meeting("m6", "halcyon", "Cut-over rehearsal", 0, [10, 0], [11, 30], {
    join: "https://meet.example/hl",
    who: 8,
  }),
  meeting("m7", "meridian", "TLS change board", 0, [11, 0], [11, 30], {
    who: 5,
  }),
  meeting("m8", "larchwood", "KPI definitions", 0, [14, 0], [15, 0], {
    where: "Studio, first floor",
    who: 3,
  }),
  meeting("m9", "kestrel", "Release go/no-go", 0, [16, 0], [16, 30], {
    who: 8,
  }),
  meeting("m10", "halcyon", "Drill window", 1, [9, 0], [10, 0], { who: 4 }),
  meeting("m11", "meridian", "Quarter planning", 1, [13, 0], [15, 0], {
    who: 9,
  }),
  {
    id: "m12",
    client: "larchwood",
    title: "Studio offsite",
    start: on(1, 0, 0),
    end: on(2, 0, 0),
    allDay: true,
  },
];

const ticket = (
  system: RadarTicket["system"],
  client: string,
  key: string,
  title: string,
  status: string,
  updated: string,
  extra: Partial<RadarTicket> = {},
): RadarTicket => ({
  system,
  client,
  key,
  title,
  url: `https://tracker.example/${key}`,
  status,
  priority: null,
  updated,
  task: null,
  ...extra,
});

/** Tickets assigned to the reader across the three trackers. */
export const storyTickets: RadarTicket[] = [
  ticket(
    "jira",
    "halcyon",
    "HAL-212",
    "Tenant cut-over runbook",
    "In Progress",
    "2026-03-12T08:10:00Z",
    { priority: "High" },
  ),
  ticket(
    "jira",
    "halcyon",
    "HAL-219",
    "Rotate staging certificate",
    "Blocked",
    "2026-03-11T16:00:00Z",
    { priority: "High" },
  ),
  ticket(
    "jira",
    "halcyon",
    "HAL-224",
    "Drill window sign-off",
    "To Do",
    "2026-03-10T11:00:00Z",
  ),
  ticket(
    "monday",
    "kestrel",
    "KF-88",
    "Partner webhooks",
    "Working on it",
    "2026-03-12T07:45:00Z",
  ),
  ticket(
    "monday",
    "kestrel",
    "KF-91",
    "Rate limits per partner",
    "Done",
    "2026-03-11T15:30:00Z",
  ),
  ticket(
    "monday",
    "kestrel",
    "KF-95",
    "Depot label printer",
    "Not started",
    "2026-03-09T09:00:00Z",
  ),
  ticket(
    "github",
    "larchwood",
    "#41",
    "Device KPIs into the warehouse",
    "In review",
    "2026-03-11T12:00:00Z",
  ),
  ticket(
    "github",
    "larchwood",
    "#44",
    "Export the studio calendar",
    "Open",
    "2026-03-08T10:00:00Z",
  ),
  ticket(
    "jira",
    "meridian",
    "MB-7",
    "TLS slice two",
    "To Do",
    "2026-03-12T06:50:00Z",
    { priority: "Medium" },
  ),
  ticket(
    "jira",
    "meridian",
    "MB-9",
    "Access review evidence",
    "In Progress",
    "2026-03-10T14:20:00Z",
  ),
];
