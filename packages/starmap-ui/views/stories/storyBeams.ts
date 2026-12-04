import type { MapBeam } from "../starmap/beams";

/** The time the story beams are read at, so their waits never change between runs. */
export const STORY_NOW = new Date("2026-11-30T12:00:00Z");

/** The needs-you amber of the invented palette. */
export const STORY_WAITING = "#ffb340";

/** An invented beam three days old at `STORY_NOW`, past the default 24-hour limit: one nobody will answer any more. */
export const STORY_OLD_BEAM: MapBeam = {
  key: "ask:herdr:server/t4",
  ship: null,
  asker: "Ledger",
  system: "Meridian Bank",
  task: "Quarter close",
  holding: true,
  since: "2026-11-27T09:00:00Z",
  question: "Can the old ledger export be switched off?",
  steps: ["Check who still reads the export"],
  note: "Its turn is over and it circles until you clear it. Your reply goes to Ledger as a new message.",
  options: [],
  answerable: true,
};

/** Three invented beams from the fixtures' fleet: two holding, one an aside, oldest last in the array. */
export const STORY_BEAMS: readonly MapBeam[] = [
  {
    key: "ask:atlas:q-alarms",
    ship: "release",
    asker: "Release",
    system: "Halcyon Labs",
    task: "Tenant cut-over",
    holding: true,
    since: "2026-11-30T11:48:00Z",
    question:
      "Should the cut-over alarms page the on-call team tonight? The runbook is at https://example.com/runbook",
    steps: ["Confirm the alarm thresholds", "Name who answers the pager"],
    note: "Its turn is over and it circles until you clear it. Your reply goes to Release as a new message.",
    options: ["Page tonight", "Wait until morning"],
    answerable: true,
  },
  {
    key: "ask:atlas:q-schema",
    ship: "schema",
    asker: "Schema",
    system: "Halcyon Labs",
    task: "Database tests",
    holding: false,
    since: "2026-11-30T11:57:00Z",
    question: "May the staging rehearsal drop the old tenant tables?",
    steps: [],
    note: "It carries on with its task while it waits. Your reply goes to Schema as a new message.",
    options: [],
    answerable: true,
  },
  {
    key: "ask:herdr:depot",
    ship: null,
    asker: "Depot planner",
    system: "Kestrel Freight",
    task: null,
    holding: true,
    since: "2026-11-30T10:30:00Z",
    question: "Which queue do the yard alerts move to first?",
    steps: [],
    note: "It paused mid-turn. Your answer goes into its prompt.",
    options: ["The new queue", "The old queue"],
    answerable: true,
  },
];
