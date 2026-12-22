import { ClosedWork } from "@atlas/core";

import type { LogItem } from "../log";

/** A finished task of the log, with its pull requests and whether it was an answered question, as the host reads them. */
export type LoggedTask = LogItem & {
  pullRequests?: string[] | null;
  question?: boolean;
};

/** What closing a task of each business value is worth, as the morning brief counts XP. */
const VALUE_POINTS: Readonly<Record<string, number>> = {
  negative: 0,
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  veryHigh: 4,
};

/** The day's haul so far, from the task log, before the evening wrap runs. */
export interface LiveHaul {
  /** The work finished today, newest first as the log has them, each task once. */
  done: readonly LoggedTask[];
  /** The questions answered today, each once; they give no XP. */
  questions: number;
  /** Their business value in XP, as the brief scores it. */
  xp: number;
  /** The distinct pull requests linked to them. */
  pullRequests: number;
}

/** Counts the day's haul from the task log while the day runs. */
export class LiveHauls {
  /** Today's finished work, its XP and its pull requests, and the questions answered. */
  static of(items: readonly LoggedTask[], today: string): LiveHaul {
    const { work: done, questions } = ClosedWork.split(
      items.filter((item) => item.doneOn === today),
      (item) => ({
        client: item.customer,
        title: item.title,
        day: today,
        question: item.question === true,
      }),
    );
    // A stored list may hold something other than a reference; only text counts.
    const pulls = new Set(
      done.flatMap((item) =>
        (item.pullRequests ?? []).filter((p) => typeof p === "string"),
      ),
    );
    return {
      done,
      xp: done.reduce(
        (sum, item) => sum + (VALUE_POINTS[item.value ?? ""] ?? 0),
        0,
      ),
      pullRequests: pulls.size,
      questions: questions.length,
    };
  }

  /** The work in one line: "3 tasks closed · 7 XP · 2 pull requests linked". */
  static words({ done, xp, pullRequests }: LiveHaul): string {
    const tasks = `${done.length} ${done.length === 1 ? "task" : "tasks"} closed`;
    const pulls = `${pullRequests} pull ${pullRequests === 1 ? "request" : "requests"} linked`;
    return `${tasks} · ${xp} XP · ${pulls}`;
  }

  /** The questions answered, in their own line, or null with none: "41 questions answered". */
  static answered(questions: number): string | null {
    if (questions < 1) return null;
    return `${questions} ${questions === 1 ? "question" : "questions"} answered`;
  }
}
