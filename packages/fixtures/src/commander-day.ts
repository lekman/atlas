/**
 * An invented day of Commander's day report, for the sample clients in
 * `dataset.ts`: the brief's load and order, a stand-up and a wrap. The
 * tasks are the sample tasks, so a card can fly to their planets.
 *
 * Every task, promise and note here is made up. See
 * .claude/rules/client-content.md.
 */
import { CommanderDay } from "@atlas/core";

type Size = { value: number; effortSize: number };
type Task = { id: string; title: string; clientId: string } & Size;

const cutOver: Task = {
  id: "cut-over",
  title: "Rehearse the tenant cut-over",
  clientId: "halcyon",
  value: 8,
  effortSize: 5,
};
const webhooks: Task = {
  id: "webhooks",
  title: "Partner webhooks",
  clientId: "kestrel",
  value: 5,
  effortSize: 3,
};
const deviceKpis: Task = {
  id: "device-kpis",
  title: "Device KPIs into the warehouse",
  clientId: "larchwood",
  value: 5,
  effortSize: 5,
};
const tlsSliceTwo: Task = {
  id: "tls-slice-two",
  title: "TLS slice two",
  clientId: "meridian",
  value: 3,
  effortSize: 2,
};

/** Invented days of the day report, for stories, tests and the demo server. */
export class SampleCommanderDay {
  /** The morning: the brief and the stand-up, before any wrap. */
  static morning(date: string): CommanderDay {
    return CommanderDay.parse({
      version: 1,
      date,
      brief: {
        generatedAt: `${date}T06:30:00Z`,
        load: {
          verdict: "full",
          planned: 15,
          capacity: 14,
          ratio: 15 / 14,
          reason: "15 effort points planned against a usual Monday of 14.",
        },
        planned: [
          { ...cutOver, position: 1, moveTo: null, why: "Due this week." },
          { ...webhooks, position: 2, moveTo: null, why: "High value." },
          { ...tlsSliceTwo, position: 3, moveTo: null, why: "Quick win." },
          {
            ...deviceKpis,
            position: 4,
            moveTo: SampleCommanderDay.nextDay(date),
            why: "Over capacity; the lightest next day takes it.",
          },
        ],
      },
      standup: {
        yesterdaysGood: "The partner API sandbox answered its first call.",
        intention: "Finish the cut-over rehearsal before lunch.",
        virtue: "courage",
        promiseKept: {
          answer: "Yes",
          evidence: "Rate limits per partner was done yesterday.",
        },
        impediment: "The staging tenant needs a fresh certificate.",
        coordination: "Ask the Halcyon agent for the drill window.",
        promises: [
          { text: "Rehearse the tenant cut-over.", taskId: cutOver.id },
        ],
        confirmed: true,
      },
    });
  }

  /** The evening: the morning's day with the wrap added. */
  static evening(date: string): CommanderDay {
    return CommanderDay.parse({
      ...SampleCommanderDay.morning(date),
      wrap: {
        generatedAt: `${date}T16:45:00Z`,
        done: [cutOver, tlsSliceTwo],
        moved: [
          { ...deviceKpis, from: date, to: SampleCommanderDay.nextDay(date) },
        ],
        held: [{ ...webhooks, claimedBy: "kestrel" }],
        promiseKept: {
          answer: "Yes",
          evidence: "Rehearse the tenant cut-over is done.",
        },
        tomorrow: ["Book the drill window with Halcyon."],
      },
    });
  }

  /** The next day, as YYYY-MM-DD. */
  static nextDay(date: string): string {
    const next = new Date(`${date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return next.toISOString().slice(0, 10);
  }
}
