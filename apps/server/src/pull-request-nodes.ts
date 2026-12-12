/**
 * Reads the parts of GitHub's pull request node that a card shows: its
 * state, its reviewers and its checks. Anything of another shape reads as
 * nothing, so an odd answer never breaks a card.
 */
import type { PullRequestCard, PullRequestReviewer } from "@atlas/core";

/** The pull request node, as the query asks for it. */
export interface PullRequestNode {
  number?: unknown;
  title?: unknown;
  url?: unknown;
  state?: unknown;
  isDraft?: unknown;
  author?: unknown;
  reviewRequests?: unknown;
  latestReviews?: unknown;
  commits?: unknown;
}

type Dict = Record<string, unknown>;

const verdicts: Record<string, PullRequestReviewer["verdict"]> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "changes requested",
  COMMENTED: "commented",
  DISMISSED: "dismissed",
};
const failedRuns = new Set([
  "FAILURE",
  "TIMED_OUT",
  "CANCELLED",
  "ACTION_REQUIRED",
  "STARTUP_FAILURE",
]);
const rollups: Record<string, PullRequestCard["checks"]> = {
  SUCCESS: "success",
  FAILURE: "failure",
  ERROR: "failure",
  PENDING: "pending",
  EXPECTED: "pending",
};

/** Reads one pull request node. */
export class PullRequestNodes {
  /** An object's fields, or none. */
  static record(value: unknown): Dict {
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Dict)
      : {};
  }

  /** A `nodes` list's items, or none. */
  static nodes(value: unknown): Dict[] {
    const list = PullRequestNodes.record(value).nodes;
    return Array.isArray(list) ? list.map(PullRequestNodes.record) : [];
  }

  /** A user's or bot's login, or null. */
  static login(value: unknown): string | null {
    const login = PullRequestNodes.record(value).login;
    return typeof login === "string" && login ? login.slice(0, 100) : null;
  }

  /** Open, draft, merged or closed. */
  static state(node: PullRequestNode): PullRequestCard["state"] {
    if (node.state === "MERGED") return "merged";
    if (node.state === "CLOSED") return "closed";
    return node.isDraft === true ? "draft" : "open";
  }

  /** Who reviewed, with their latest verdict, then who is asked to and has not yet. */
  static reviewers(node: PullRequestNode): PullRequestReviewer[] {
    const seen = new Map<string, PullRequestReviewer>();
    for (const review of PullRequestNodes.nodes(node.latestReviews)) {
      const name = PullRequestNodes.login(review.author);
      const verdict = verdicts[String(review.state)];
      if (name && verdict && !seen.has(name)) seen.set(name, { name, verdict });
    }
    for (const request of PullRequestNodes.nodes(node.reviewRequests)) {
      const asked = PullRequestNodes.record(request.requestedReviewer);
      const name =
        PullRequestNodes.login(asked) ??
        (typeof asked.name === "string" ? asked.name.slice(0, 100) : null);
      if (name && !seen.has(name))
        seen.set(name, { name, verdict: "requested" });
    }
    return [...seen.values()];
  }

  /** The head commit's combined check state, and the names of the checks that failed. */
  static checks(
    node: PullRequestNode,
  ): Pick<PullRequestCard, "checks" | "failedChecks"> {
    const commit = PullRequestNodes.record(
      PullRequestNodes.nodes(node.commits)[0]?.commit,
    );
    const rollup = PullRequestNodes.record(commit.statusCheckRollup);
    const failed = PullRequestNodes.nodes(rollup.contexts)
      .filter(
        (c) =>
          failedRuns.has(String(c.conclusion)) ||
          c.state === "FAILURE" ||
          c.state === "ERROR",
      )
      .map((c) => String(c.name ?? c.context ?? "").slice(0, 200))
      .filter(Boolean);
    return {
      checks: rollups[String(rollup.state)] ?? "none",
      failedChecks: [...new Set(failed)].slice(0, 20),
    };
  }
}
