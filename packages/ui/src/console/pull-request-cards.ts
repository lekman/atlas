/**
 * How the console finds the card for a pull request reference: one finder
 * for the page, given through `PullRequestCards`, that asks the dashboard
 * host's `pull_request` tool and keeps each answer for a minute. Without a
 * finder, as in most stories, every reference stays plain text.
 */
import {
  PullRequestLookup as Lookup,
  type PullRequestLookup,
  PullRequestMentions,
} from "@atlas/core";
import { createContext } from "react";

/** Finds the card for one reference; never rejects. */
export type PullRequestFinder = (
  reference: string,
) => Promise<PullRequestLookup>;

/** The page's finder, or null to leave every reference plain. */
export const PullRequestCards = createContext<PullRequestFinder | null>(null);

const KEEP_MILLISECONDS = 60_000;
const KEEP_FAILURE_MILLISECONDS = 10_000;
const unreachable: PullRequestLookup = { found: false, reason: "unreachable" };

/** Builds finders. */
export class PullRequestFinders {
  /**
   * A finder over `ask`, which calls the host's tool. An answer of another
   * shape, or a failed call, reads as unreachable and is asked again after
   * ten seconds; every other answer is kept for a minute.
   */
  static cached(
    ask: (reference: string) => Promise<unknown>,
    now: () => number = Date.now,
  ): PullRequestFinder {
    const kept = new Map<
      string,
      { at: number; keep: number; answer: Promise<PullRequestLookup> }
    >();
    return (reference) => {
      const mention = PullRequestMentions.only(reference);
      if (!mention) return Promise.resolve({ found: false, reason: "unknown" });
      const key = PullRequestMentions.key(mention);
      const hit = kept.get(key);
      if (hit && now() - hit.at < hit.keep) return hit.answer;
      const entry = {
        at: now(),
        keep: KEEP_MILLISECONDS,
        answer: Promise.resolve(unreachable),
      };
      entry.answer = ask(reference.trim()).then(
        (value) => {
          const parsed = Lookup.safeParse(value);
          if (parsed.success && !PullRequestFinders.failed(parsed.data))
            return parsed.data;
          entry.keep = KEEP_FAILURE_MILLISECONDS;
          return parsed.success ? parsed.data : unreachable;
        },
        () => {
          entry.keep = KEEP_FAILURE_MILLISECONDS;
          return unreachable;
        },
      );
      kept.set(key, entry);
      return entry.answer;
    };
  }

  /** Whether an answer says GitHub could not be read, which is worth asking again soon. */
  private static failed(answer: PullRequestLookup): boolean {
    return !answer.found && answer.reason === "unreachable";
  }
}
