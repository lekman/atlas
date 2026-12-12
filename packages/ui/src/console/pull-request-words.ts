/**
 * The words a pull request card shows: its state, who reviews it and how
 * its checks stand. Kept apart from the card so each line can be tested.
 */
import type { PullRequestCard } from "@atlas/core";

const stateWords: Record<PullRequestCard["state"], string> = {
  open: "Open",
  draft: "Draft",
  merged: "Merged",
  closed: "Closed",
};

/** The card's words. */
export class PullRequestWords {
  /** Open, Draft, Merged or Closed. */
  static state(card: Pick<PullRequestCard, "state">): string {
    return stateWords[card.state];
  }

  /** `owner/name#12`, as GitHub spells it. */
  static reference(
    card: Pick<PullRequestCard, "repository" | "number">,
  ): string {
    return `${card.repository}#${card.number}`;
  }

  /** Who opened it. */
  static author(card: Pick<PullRequestCard, "author">): string {
    return card.author
      ? `Opened by ${card.author}`
      : "Opened by a deleted account";
  }

  /** Each reviewer with what they did, or that nobody reviews it yet. */
  static reviewers(card: Pick<PullRequestCard, "reviewers">): string {
    if (!card.reviewers.length) return "No reviewers yet";
    const each = card.reviewers.map((r) => `${r.name} (${r.verdict})`);
    return `Reviewers: ${each.join(", ")}`;
  }

  /** How the checks stand, naming the ones that failed. */
  static checks(
    card: Pick<PullRequestCard, "checks" | "failedChecks">,
  ): string {
    switch (card.checks) {
      case "success":
        return "Checks pass";
      case "pending":
        return "Checks running";
      case "none":
        return "No checks";
      default:
        return card.failedChecks.length
          ? `Checks failed: ${card.failedChecks.join(", ")}`
          : "Checks failed";
    }
  }
}
