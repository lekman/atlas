/**
 * What Atlas shows for a GitHub fact: the check state of a pull request,
 * and the event text for an `events.jsonl` line.
 */
import type { TrackedPullRequest } from "@atlas/core";

import type { CiState } from "./github-contract";

/** The contract's own suggestion for a consumer with fewer check states. */
export function checksOf(ci: CiState | null): TrackedPullRequest["checks"] {
  switch (ci) {
    case "SUCCESS":
      return "passing";
    case "FAILURE":
    case "ERROR":
      return "failing";
    case "PENDING":
    case "EXPECTED":
      return "pending";
    case null:
      return "none";
  }
}

/**
 * The Atlas event text for a line, built from its event and number alone,
 * so no text anyone wrote on GitHub can reach the log.
 */
export function eventText(line: { event: string; number: number }): string {
  switch (line.event) {
    case "approved":
      return `Pull request #${line.number} approved`;
    case "ci_failed":
      return `Pull request #${line.number}: checks failed`;
    case "checks_passed":
      return `Pull request #${line.number}: checks passed`;
    case "conflict":
      return `Pull request #${line.number}: merge conflict`;
    case "merged":
      return `Pull request #${line.number} merged`;
    case "closed":
      return `Pull request #${line.number} closed without merging`;
    case "released":
      return `Pull request #${line.number} released`;
    case "review_requested":
      return `Pull request #${line.number}: your review requested`;
    case "changes_requested":
      return `Pull request #${line.number}: changes requested`;
    case "issue_assigned":
      return `Issue #${line.number} assigned`;
    case "issue_closed":
      return `Issue #${line.number} closed`;
    default:
      return `#${line.number}: ${line.event.replaceAll("_", " ")}`;
  }
}
