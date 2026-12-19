// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { parseMarkdown, splitFrontMatter } from "@atlas/core/markdown";
import { useMemo } from "react";

import { field, liveStatus, trackerSystem } from "../../sidebar/details/model";
import { safeUrl } from "../../sidebar/trackers/model";
import { DetailActions } from "./DetailActions.view";
import { DetailFacts } from "./DetailFacts.view";
import { DetailPage } from "./DetailPage.view";
import { DetailPulls } from "./DetailPulls.view";
import { ticketStatusOf } from "./task-detail";
import type { TaskDetailProps, TicketFact } from "./types";

/**
 * One task in full. The title, with the actions at its top right on a wide
 * pane (they wrap under it on a narrow one), then its facts, its details
 * page from the vault and its pull requests. Stacked in that order on a
 * narrow pane; from 820 px wide, as in an agent's view, the details page has
 * the body to itself and the facts and pull requests sit in a column on the
 * right. A new task starts clean: its dropdowns and Read more reset.
 */
export function TaskDetail(props: TaskDetailProps) {
  const { task, details, pulls, mondayPrefix, jiraStatuses, request } = props;
  const page = details.state === "ready" ? details.page : null;
  const { fields, blocks } = useMemo(() => {
    if (!page) return { fields: [] as Array<[string, string]>, blocks: [] };
    const split = splitFrontMatter(page.md);
    return { fields: split.fields, blocks: parseMarkdown(split.body) };
  }, [page]);
  const prs = pulls?.prs ?? [];
  const status = liveStatus(task, {
    pageStatus: field(fields, "status"),
    openPullRequests: prs.filter((p) => p.state === "open").length,
    draftPullRequests: prs.filter((p) => p.state === "draft").length,
  });
  const key = field(fields, "tracker") ?? task.key;
  const system = key ? trackerSystem(key, mondayPrefix) : null;
  const ticket: TicketFact | null =
    key && system
      ? {
          key,
          system,
          url: safeUrl(field(fields, "url")) ?? safeUrl(task.link),
          status: ticketStatusOf(key, system, jiraStatuses),
        }
      : null;
  const statusWord = `${status.label[0]!.toUpperCase()}${status.label.slice(1)}`;
  return (
    <article className="console-detail" aria-labelledby="console-detail-title">
      <header className="console-detail-head">
        <h2 id="console-detail-title">{task.title}</h2>
        {task.done ? (
          <span className="console-done-tag">Done</span>
        ) : (
          <DetailActions {...props} />
        )}
      </header>
      {request ? (
        <p className="console-request" role="status">
          {request}
        </p>
      ) : null}
      <div className="console-detail-body" key={task.ref}>
        <DetailFacts {...props} statusWord={statusWord} ticket={ticket} />
        <DetailPage {...props} blocks={blocks} />
        <DetailPulls {...props} />
      </div>
    </article>
  );
}
