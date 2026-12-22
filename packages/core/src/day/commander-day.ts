/**
 * One day of Commander's day report, as Atlas reads it: the brief's load
 * and order, the stand-up, and what the wrap closed. It follows the day
 * file contract that the commander plugin's `export.ts` prints, without its
 * private parts.
 *
 * Only the fields the cards show are named. No object is strict, so a field
 * this schema does not name is dropped when parsed: a newer day file never
 * breaks an older Atlas, and anything about money that a day file might
 * carry is dropped too, because no field here names it.
 */
import { z } from "zod/v4";

/** The contract versions Atlas knows. A day at another version is refused. */
export const commanderDayVersions = [1] as const;

const day = z.iso.date();
const points = z.number().nonnegative();

/** How full the day is against a usual day of its weekday. */
export const CommanderDayLoad = z.object({
  verdict: z.enum(["overloaded", "full", "room", "unknown"]),
  /** Effort points planned for the day. */
  planned: points,
  /** Effort points a usual day closes, or null when the log is too thin. */
  capacity: points.nullable(),
  /** planned / capacity, or null with no capacity. */
  ratio: points.nullable(),
  reason: z.string(),
});
/** How full the day is; see `CommanderDayLoad`. */
export type CommanderDayLoad = z.infer<typeof CommanderDayLoad>;

/** One task in the brief's order for the day. */
export const CommanderDayPlanned = z.object({
  id: z.string().min(1),
  title: z.string(),
  clientId: z.string().min(1),
  position: z.number().int().positive(),
  /** The day it should move to, or null to keep it today. */
  moveTo: day.nullable(),
  why: z.string(),
  /** Value points. */
  value: points,
  /** Effort points. */
  effortSize: points,
});
/** One task in the order; see `CommanderDayPlanned`. */
export type CommanderDayPlanned = z.infer<typeof CommanderDayPlanned>;

/** Whether yesterday's promise was kept, and what shows it. */
export const CommanderDayPromiseKept = z.object({
  answer: z.enum(["Yes", "No", "Partial", "Unclear", "No promise"]),
  evidence: z.string(),
});
/** Whether yesterday's promise was kept; see `CommanderDayPromiseKept`. */
export type CommanderDayPromiseKept = z.infer<typeof CommanderDayPromiseKept>;

/** The internal stand-up, in its five sections and the promises for today. */
export const CommanderDayStandup = z.object({
  yesterdaysGood: z.string(),
  intention: z.string(),
  virtue: z.enum(["wisdom", "justice", "courage", "temperance"]),
  promiseKept: CommanderDayPromiseKept,
  impediment: z.string(),
  coordination: z.string(),
  promises: z.array(
    z.object({ text: z.string(), taskId: z.string().optional() }),
  ),
  /** False until the operator confirms or edits the draft. */
  confirmed: z.boolean(),
});
/** The internal stand-up; see `CommanderDayStandup`. */
export type CommanderDayStandup = z.infer<typeof CommanderDayStandup>;

/** One task the wrap counted. */
export const CommanderDayWrapItem = z.object({
  id: z.string().min(1),
  title: z.string(),
  clientId: z.string().min(1),
  value: points,
  effortSize: points,
});
/** One task the wrap counted; see `CommanderDayWrapItem`. */
export type CommanderDayWrapItem = z.infer<typeof CommanderDayWrapItem>;

/** What the wrap closed, moved and left with other sessions. */
export const CommanderDayWrap = z.object({
  generatedAt: z.string(),
  done: z.array(CommanderDayWrapItem),
  /** Questions the operator answered that day, counted apart from the work and worth no XP; left out by an older wrap. */
  answered: z.number().int().min(0).optional(),
  moved: z.array(
    CommanderDayWrapItem.extend({ from: day.nullable(), to: day }),
  ),
  held: z.array(CommanderDayWrapItem.extend({ claimedBy: z.string() })),
  promiseKept: CommanderDayPromiseKept.nullable(),
  /** What to prepare for the next working day. */
  tomorrow: z.array(z.string()),
});
/** What the wrap closed; see `CommanderDayWrap`. */
export type CommanderDayWrap = z.infer<typeof CommanderDayWrap>;

/** The brief's judgement of the day: its load and its order. */
export const CommanderDayBrief = z.object({
  generatedAt: z.string(),
  load: CommanderDayLoad,
  planned: z.array(CommanderDayPlanned),
});
/** The brief's judgement of the day; see `CommanderDayBrief`. */
export type CommanderDayBrief = z.infer<typeof CommanderDayBrief>;

/**
 * One day, as `GET /api/day` serves it. A file with no version is
 * version 1, as the contract says.
 */
export const CommanderDay = z.object({
  version: z
    .literal(commanderDayVersions)
    .optional()
    .transform((v) => v ?? 1),
  date: day,
  brief: CommanderDayBrief.optional(),
  standup: CommanderDayStandup.optional(),
  wrap: CommanderDayWrap.optional(),
});
/** One day of the day report; see `CommanderDay`. */
export type CommanderDay = z.infer<typeof CommanderDay>;
