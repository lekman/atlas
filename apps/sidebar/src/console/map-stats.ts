import type { MapStatsView } from "@atlas/starmap-ui";

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const numbers = (value: Fields, keys: readonly string[]) =>
  keys.every((key) => isNumber(value[key]));

const isTally = (value: unknown) =>
  isObject(value) && numbers(value, ["done", "xp", "ore"]);

const isReading = (value: unknown) =>
  isObject(value) &&
  [value.lastDay, value.average30].every((v) => v === null || isNumber(v));

const isLastDay = (value: unknown) =>
  value === null ||
  (isObject(value) &&
    typeof value.date === "string" &&
    numbers(value, ["done", "xp", "ore", "hours", "meetingHours"]));

const isPilot = (value: unknown) =>
  isObject(value) &&
  numbers(value, ["level", "xp", "levelFloor", "levelCeiling", "streak"]) &&
  isTally(value.today) &&
  isTally(value.week) &&
  isLastDay(value.lastDay) &&
  isReading(value.yield) &&
  isReading(value.focus) &&
  (value.estimatedBefore === null || typeof value.estimatedBefore === "string");

const isSystem = (value: unknown) =>
  isObject(value) &&
  typeof value.clientId === "string" &&
  isTally(value.today) &&
  isTally(value.week) &&
  isNumber(value.streak);

/**
 * Reads the stats the map tool sends with the map, for the Star Map's
 * cards. A server in an older or newer version may send them in another
 * shape, so every field the cards read is checked here: a missing field,
 * or a value of the wrong kind, gives null, and the map draws without
 * cards. Fields the cards do not read are let through.
 *
 * The checks mirror `MapStats` from `@atlas/core` by hand. Once that
 * schema is on main, `read` can use `MapStats.safeParse(value)` instead.
 * That schema is strict, so it also refuses fields it does not know.
 */
export class MapStatsReader {
  /** The stats, when the cards can draw every field; null otherwise. */
  static read(value: unknown): MapStatsView | null {
    return isObject(value) &&
      typeof value.asOf === "string" &&
      isPilot(value.pilot) &&
      Array.isArray(value.systems) &&
      value.systems.every(isSystem)
      ? (value as unknown as MapStatsView)
      : null;
  }
}
