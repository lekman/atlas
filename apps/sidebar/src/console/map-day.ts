import type { DayView } from "@atlas/starmap-ui";

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === "string";

const oneOf =
  (allowed: readonly string[]) =>
  (value: unknown): boolean =>
    typeof value === "string" && allowed.includes(value);

const isVerdict = oneOf(["overloaded", "full", "room", "unknown"]);
const isAnswer = oneOf(["Yes", "No", "Partial", "Unclear", "No promise"]);
const isVirtue = oneOf(["wisdom", "justice", "courage", "temperance"]);

/** Whether the text is a real calendar day as YYYY-MM-DD. */
const isDay = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
  );
};

const texts = (value: Fields, keys: readonly string[]) =>
  keys.every((key) => isText(value[key]));

const list = (value: unknown, each: (item: unknown) => boolean) =>
  Array.isArray(value) && value.every(each);

const isTask = (value: unknown): value is Fields =>
  isObject(value) &&
  texts(value, ["id", "title", "clientId"]) &&
  isNumber(value.value) &&
  isNumber(value.effortSize);

const isKept = (value: unknown) =>
  isObject(value) && isAnswer(value.answer) && isText(value.evidence);

const isBrief = (value: unknown) =>
  isObject(value) &&
  isObject(value.load) &&
  isVerdict(value.load.verdict) &&
  isText(value.load.reason) &&
  isNumber(value.load.planned) &&
  (value.load.capacity === null || isNumber(value.load.capacity)) &&
  list(
    value.planned,
    (t) =>
      isTask(t) &&
      isNumber(t.position) &&
      isText(t.why) &&
      (t.moveTo === null || isDay(t.moveTo)),
  );

const isStandup = (value: unknown) =>
  isObject(value) &&
  texts(value, ["yesterdaysGood", "intention", "impediment", "coordination"]) &&
  isVirtue(value.virtue) &&
  isKept(value.promiseKept) &&
  list(value.promises, (p) => isObject(p) && isText(p.text)) &&
  typeof value.confirmed === "boolean";

const isWrap = (value: unknown) =>
  isObject(value) &&
  list(value.done, isTask) &&
  list(value.moved, (t) => isTask(t) && isDay(t.to)) &&
  list(value.held, (t) => isTask(t) && isText(t.claimedBy)) &&
  (value.promiseKept === null || isKept(value.promiseKept)) &&
  list(value.tomorrow, isText);

/**
 * Reads today in Commander's day report, as the map tool sends it, for the
 * day report's cards. Every field the cards read is checked here; a part
 * in a shape the cards do not know is dropped, and the other parts still
 * show. A day with no date, or no part the cards can show, gives null.
 */
export class MapDayReader {
  /** The day, with only the parts the cards can draw; null otherwise. */
  static read(value: unknown): DayView | null {
    if (!isObject(value) || !isDay(value.date)) return null;
    const day: DayView = { date: value.date };
    if (isBrief(value.brief)) day.brief = value.brief as DayView["brief"];
    if (isStandup(value.standup))
      day.standup = value.standup as DayView["standup"];
    if (isWrap(value.wrap)) day.wrap = value.wrap as DayView["wrap"];
    return day.brief || day.standup || day.wrap ? day : null;
  }
}
