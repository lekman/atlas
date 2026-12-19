/**
 * The GitHub GraphQL query for a pull request card, and its answer read
 * into a card. One query asks every candidate repository at once, each
 * under its own alias, so a reference without its owner costs one call.
 */
import { PullRequestCard, type PullRequestReviewer } from "@atlas/core";

import { type PullRequestNode, PullRequestNodes } from "./pull-request-nodes";

/** A repository a reference may name. */
export interface Candidate {
  owner: string;
  name: string;
}

const FIELDS = `number title url state isDraft author { login }
  reviewRequests(first: 20) { nodes { requestedReviewer {
    ... on User { login } ... on Team { name } ... on Bot { login } } } }
  latestReviews(first: 20) { nodes { author { login } state } }
  commits(last: 1) { nodes { commit { statusCheckRollup { state
    contexts(first: 100) { nodes { ... on CheckRun { name conclusion }
      ... on StatusContext { context state } } } } } } }`;

/** Builds the query and reads its answer. */
export class PullRequestQuery {
  /** The query for `number` in each candidate, with alias `r0`, `r1`, and so on. */
  static text(candidates: readonly Candidate[], number: number): string {
    const parts = candidates.map(
      (c, i) =>
        `r${i}: repository(owner: ${JSON.stringify(c.owner)}, name: ${JSON.stringify(c.name)}) { nameWithOwner pullRequest(number: ${number}) { ${FIELDS} } }`,
    );
    return `query { ${parts.join(" ")} }`;
  }

  /**
   * Each candidate's answer, in order: null when the repository does not
   * exist or this account cannot see it, else its name and its pull
   * request, null when the number is not a pull request.
   */
  static repositories(
    data: unknown,
    count: number,
  ): ({ repository: string; pullRequest: unknown } | null)[] {
    const record = PullRequestNodes.record(data);
    return Array.from({ length: count }, (_, i) => {
      const found = PullRequestNodes.record(record[`r${i}`]);
      return typeof found.nameWithOwner === "string"
        ? { repository: found.nameWithOwner, pullRequest: found.pullRequest }
        : null;
    });
  }

  /** The card for one pull request node, or null when GitHub's answer has another shape. */
  static card(
    repository: string,
    value: unknown,
    fetchedAt: Date,
  ): PullRequestCard | null {
    const node = PullRequestNodes.record(value) as PullRequestNode;
    const author = PullRequestNodes.login(node.author);
    const reviewers: PullRequestReviewer[] = PullRequestNodes.reviewers(
      node,
    ).filter((reviewer) => reviewer.name !== author);
    const { checks, failedChecks } = PullRequestNodes.checks(node);
    const parsed = PullRequestCard.safeParse({
      repository,
      number: node.number,
      url: node.url,
      title: typeof node.title === "string" ? node.title.slice(0, 500) : "",
      state: PullRequestNodes.state(node),
      author,
      reviewers: reviewers.slice(0, 50),
      checks,
      failedChecks,
      fetchedAt: fetchedAt.toISOString(),
    });
    return parsed.success ? parsed.data : null;
  }
}
