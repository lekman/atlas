import { type PythonDict, PythonValues } from "../python-values";

const DAY_MS = 86_400_000;

/** How long an ask waits before it goes stale. */
const STALE_AFTER_MS = 7 * DAY_MS;

/** A `since` that holds a date and no time, as Commander asks give it. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Words that make an ask about money: any currency symbol, a currency code, a bill, a payment. */
const MONEY =
  /\p{Sc}|\((money)\b|(?<![\p{L}\p{N}_])(sek|eur|usd|gbp|kr|invoice|bill|payment|pay|money)(?![\p{L}\p{N}_])/iu;

/** Marks an ask only the operator can do, as a To do item's reason does. */
const OWNER_ONLY = /\(identity\b|owner-only|owner only/iu;

/**
 * Which asks have waited too long to stay on the lists. A stale ask is
 * kept, marked, so a search still finds it; one about money, or one only
 * the operator can do, never goes stale.
 */
export class WaitingAge {
  /** Whether an ask stays on the lists however long it waits. */
  static keeps(item: PythonDict): boolean {
    const text = ["ask", "title", "reason", "detail"]
      .map((key) => PythonValues.text(item[key]))
      .join(" ");
    return MONEY.test(text) || OWNER_ONLY.test(text);
  }

  /**
   * Marks each ask that started waiting more than seven days before `now`.
   * A `since` with only a date counts from the end of that day, so an ask
   * never goes stale early.
   */
  static mark(items: PythonDict[], now: Date): PythonDict[] {
    for (const item of items) {
      const text = PythonValues.text(item.since);
      const since = Date.parse(text) + (DATE_ONLY.test(text) ? DAY_MS : 0);
      if (Number.isNaN(since) || WaitingAge.keeps(item)) continue;
      if (now.getTime() - since > STALE_AFTER_MS) item.stale = true;
    }
    return items;
  }
}
