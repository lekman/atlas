import type { Block } from "@atlas/core/markdown";
import { useMemo, useState } from "react";

import { MarkdownBlocks } from "../../markdown/MarkdownBlocks";
import { formatAgo } from "../../sidebar/format";
import { previewBlocks } from "./task-detail";
import type { TaskDetailProps } from "./types";

/** What the details page section draws from. */
export type DetailPageProps = Pick<
  TaskDetailProps,
  "task" | "details" | "now" | "commanderBusy" | "onPlan"
> & {
  /** The page's body, parsed, without its front matter. */
  blocks: readonly Block[];
};

const httpsOnly = (href: string) => /^https:\/\//i.test(href);

/** A note that the vault gave only the start of a long page. */
const CUT_NOTE = (
  <p className="console-note">Only the start of a long page is shown.</p>
);

/** The page itself: its start, and the rest behind Read more on a phone. */
function PageText({
  blocks,
  truncated,
}: {
  blocks: readonly Block[];
  truncated: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const preview = useMemo(() => previewBlocks(blocks), [blocks]);
  return (
    <div className="console-md">
      <MarkdownBlocks blocks={preview.blocks} allowLink={httpsOnly} />
      {preview.more ? (
        <>
          {/* The rest stays in the page; console.css hides it in the sidebar
              and on a phone until Read more, and shows it on a full page. */}
          <div className="console-read-rest" data-open={expanded}>
            <MarkdownBlocks
              blocks={blocks.slice(preview.blocks.length)}
              allowLink={httpsOnly}
            />
            {truncated ? CUT_NOTE : null}
          </div>
          <button
            type="button"
            className="console-read-more"
            aria-expanded={expanded}
            onClick={() => setExpanded((was) => !was)}
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        </>
      ) : truncated ? (
        CUT_NOTE
      ) : null}
    </div>
  );
}

/**
 * The task's details page from the vault, or why there is none. A page
 * opens at its start with Read more in the sidebar and on a phone, and whole
 * on a full page. With no page, Plan asks Commander for one.
 */
export function DetailPage({
  task,
  details,
  now,
  commanderBusy,
  onPlan,
  blocks,
}: DetailPageProps) {
  const busy = Boolean(commanderBusy);
  return (
    <section
      className="console-detail-section console-detail-page"
      aria-label="Details"
    >
      <h3 className="console-label">
        Details
        {details.state === "ready" && details.copiedAt
          ? ` · copy from ${formatAgo(new Date(details.copiedAt), now)}`
          : ""}
      </h3>
      {details.state === "loading" ? (
        <p className="console-note">Reading the page…</p>
      ) : null}
      {details.state === "none" ? (
        <p className="console-note">No details recorded.</p>
      ) : null}
      {details.state === "none" && onPlan && !task.done ? (
        <button
          type="button"
          className="console-secondary console-plan"
          aria-disabled={busy || undefined}
          title={
            commanderBusy ?? "Ask Commander for a details page with a test plan"
          }
          onClick={() => !busy && onPlan(task)}
        >
          Plan
        </button>
      ) : null}
      {details.state === "missing" ? (
        <p className="console-note">
          The page is in the vault, but this device cannot read it and has no
          copy yet.
        </p>
      ) : null}
      {details.state === "ready" ? (
        <PageText blocks={blocks} truncated={Boolean(details.page.truncated)} />
      ) : null}
    </section>
  );
}
