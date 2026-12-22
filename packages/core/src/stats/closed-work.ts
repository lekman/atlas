/**
 * What counts as closed work. An answered question is a task too: a
 * to-do for the operator that an agent raised at the end of a reply, whose
 * summary starts "A to-do for <name>, raised by". It counts as a question
 * answered, never as work and never with XP. The same task closed twice
 * under one title for one client on one day counts once. A dropped task is
 * never read as closed.
 */
export class ClosedWork {
  /** The day these rules start for the map's running totals: nothing earlier is counted again. */
  static readonly RULES_FROM = "2026-12-22";

  /** The summary of an answered question, as a regular expression. */
  static readonly QUESTION = /^A to-do for [\s\S]*, raised by /;

  /** The same pattern for SQL's LIKE; both accept a name with a comma in it. */
  static readonly QUESTION_LIKE = "A to-do for %, raised by %";

  /** Whether a task with this summary is an answered question. */
  static isQuestion(summary: string | null | undefined): boolean {
    return ClosedWork.QUESTION.test(summary ?? "");
  }

  /** What makes two closed tasks the same: the client, the title in any case and spacing, and the day. */
  static key(client: string, title: string, day: string): string {
    return [client, title.trim().replace(/\s+/g, " ").toLowerCase(), day].join(
      "\u001f",
    );
  }

  /**
   * Splits closed tasks into work and questions, each counted once. The
   * first of two that are the same is kept, so the newest first order of a
   * log stays as it was.
   */
  static split<T>(
    tasks: readonly T[],
    read: (task: T) => {
      client: string;
      title: string;
      day: string;
      question: boolean;
    },
  ): { work: T[]; questions: T[] } {
    const seen = new Set<string>();
    const work: T[] = [];
    const questions: T[] = [];
    for (const task of tasks) {
      const { client, title, day, question } = read(task);
      // Work and questions are counted apart, so a question never hides the work of the same name.
      const key = `${question}\u001f${ClosedWork.key(client, title, day)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      (question ? questions : work).push(task);
    }
    return { work, questions };
  }
}
