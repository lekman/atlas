import { TaskItems } from "./task-items";

/** One task_search: its arguments in, its items out. */
export type TaskSearch = (args: Record<string, unknown>) => Promise<unknown[]>;

/** The most items one search returns. */
const LIMIT = 200;

/** Which of a client's tasks are questions, not work. */
export class QuestionRefs {
  /**
   * The refs of one client's tasks that are questions: to-dos an agent
   * raised for the operator, whose summary starts "A to-do for". Open ones
   * at any date, and done or dropped ones scheduled from two weeks back to
   * a month ahead, because a question is often moved to a later day before
   * it is closed. The search returns no summaries, so it asks for that text.
   */
  static async of(
    search: TaskSearch,
    clientId: string,
    today: string,
  ): Promise<Set<string>> {
    const ask = { clientId, limit: LIMIT, text: "A to-do for" };
    const found = [
      ...(await search(ask)),
      ...(await QuestionRefs.closed(
        search,
        { ...ask, states: ["done", "dropped"] },
        QuestionRefs.shift(today, -14),
        QuestionRefs.shift(today, 30),
      )),
    ];
    return new Set(found.map((task) => TaskItems.ref(task)));
  }

  /**
   * The closed questions scheduled from `from` to `to`. A search returns at
   * most 200 items, most important first, so a full answer is asked again
   * as two halves of the days, until one day is left.
   */
  static async closed(
    search: TaskSearch,
    ask: Record<string, unknown>,
    from: string,
    to: string,
  ): Promise<unknown[]> {
    const found = await search({
      ...ask,
      scheduledFrom: from,
      scheduledTo: to,
    });
    if (found.length < LIMIT || from === to) return found;
    const days = QuestionRefs.days(from, to);
    const middle = QuestionRefs.shift(from, Math.floor(days / 2));
    return [
      ...(await QuestionRefs.closed(search, ask, from, middle)),
      ...(await QuestionRefs.closed(
        search,
        ask,
        QuestionRefs.shift(middle, 1),
        to,
      )),
    ];
  }

  /** The date `days` days after `date`, both YYYY-MM-DD. */
  static shift(date: string, days: number): string {
    const day = new Date(`${date}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + days);
    return day.toISOString().slice(0, 10);
  }

  /** The number of days from `from` to `to`. */
  static days(from: string, to: string): number {
    return Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
        86400000,
    );
  }
}

/** How long a client's question refs are kept. */
const KEPT_FOR = 5 * 60_000;

/**
 * One client's question refs, kept for five minutes: the worklist and the
 * Log both ask, and each search takes several calls to the task database.
 * Reads that ask together share one search, and a failed search is not kept.
 */
export class KeptQuestionRefs {
  readonly #kept = new Map<
    string,
    { at: number; refs: Promise<Set<string>> }
  >();

  /** How many clients' refs are kept now. */
  get size(): number {
    return this.#kept.size;
  }

  /** Drops the entries older than KEPT_FOR; a search that is still running is younger. */
  #forgetOld(): void {
    for (const [key, entry] of this.#kept)
      if (this.now() - entry.at >= KEPT_FOR) this.#kept.delete(key);
  }

  /** @param now the clock, in milliseconds */
  constructor(private readonly now: () => number = Date.now) {}

  /** The refs from the last five minutes in this database, or a new search. */
  of(
    search: TaskSearch,
    clientId: string,
    today: string,
    database: string,
  ): Promise<Set<string>> {
    const key = `${database} ${clientId} ${today}`;
    const kept = this.#kept.get(key);
    if (kept !== undefined && this.now() - kept.at < KEPT_FOR) return kept.refs;
    this.#forgetOld();
    const entry = {
      at: this.now(),
      refs: QuestionRefs.of(search, clientId, today),
    };
    this.#kept.set(key, entry);
    entry.refs.catch(() => {
      if (this.#kept.get(key) === entry) this.#kept.delete(key);
    });
    return entry.refs;
  }
}
