import type { PullRequest } from "../../sidebar/details/pulls";
import { ticketLabel } from "../../sidebar/details/model";
import { formatAgo } from "../../sidebar/format";
import { safeUrl } from "../../sidebar/trackers/model";
import { TaskDetailRules } from "./task-detail";
import { PULL_STATE_WORDS, type TaskDetailProps } from "./types";

/** What the pull requests section draws from. */
export type DetailPullsProps = Pick<
  TaskDetailProps,
  "pulls" | "pullsCopy" | "pullsLoading" | "now"
>;

/** One pull request: its state, its link and title, review and checks. */
function PullRow({ pull }: { pull: PullRequest }) {
  const label = ticketLabel(`${pull.repo}#${pull.number}`);
  const url = safeUrl(pull.url);
  const facts = TaskDetailRules.pullFacts(pull);
  return (
    <li className="console-pull" data-state={pull.state}>
      <span className="console-pull-state">{PULL_STATE_WORDS[pull.state]}</span>
      <span className="console-pull-main">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer noopener">
            {label}
          </a>
        ) : (
          label
        )}{" "}
        {pull.title}
        {facts ? <span className="console-pull-facts">{facts}</span> : null}
      </span>
    </li>
  );
}

/**
 * The task's pull requests with their review and checks, a shimmer while
 * they are still being looked for, and how old a stored copy is.
 */
export function DetailPulls({
  pulls,
  pullsCopy = false,
  pullsLoading = false,
  now,
}: DetailPullsProps) {
  const prs = pulls?.prs ?? [];
  return (
    <section
      className="console-detail-section console-detail-pulls"
      aria-label="Pull requests"
    >
      <h3 className="console-label">
        Pull requests
        {pullsCopy && pulls?.fetchedAt
          ? ` · copy from ${formatAgo(new Date(pulls.fetchedAt), now)}`
          : ""}
      </h3>
      {pullsLoading && !prs.length ? (
        <ul className="console-pulls" aria-busy="true">
          {[0, 1].map((n) => (
            <li key={n} className="console-pull console-shimmer">
              <span className="console-visually-hidden">
                Looking for pull requests
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {!pullsLoading && !prs.length ? (
        <p className="console-note">No pull requests associated.</p>
      ) : null}
      {prs.length ? (
        <ul className="console-pulls">
          {prs.map((pull) => (
            <PullRow key={`${pull.repo}#${pull.number}`} pull={pull} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
