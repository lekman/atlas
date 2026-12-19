// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useId } from "react";

import { formatAgo } from "../../sidebar/format";
import { askText, waitingSource } from "../../sidebar/waiting/model";
import { PullRequestText } from "../PullRequestText";
import { BeamAsks } from "./beam-asks";
import { BeamForm } from "./BeamForm";
import { HerdrAskNote } from "./HerdrAskNote";
import type { BeamDetailProps } from "./types";

/**
 * One ask in full, and its answer form: the asker's options (the
 * recommended one marked), or Other in your own words, with an optional
 * note. Send, Done, Dismiss and Copy reference sit in one row, as the
 * task detail's actions do. Done shows for an ask that is a task, and
 * completes the task today. Sending or dismissing changes nothing on screen but
 * the buttons, which wait until Commander has the answer; the list then
 * comes back. The answer goes to whoever asked; it approves nothing by
 * itself.
 */
export function BeamDetail({
  item,
  clientName,
  operator,
  pending = false,
  failed = null,
  onSend,
  onDone,
  onDismiss,
  onCopy,
  onOpenTask,
  now,
}: BeamDetailProps) {
  const name = useId();
  const ask = askText(item, operator).ask;
  const from = BeamAsks.asker(item);
  const source = waitingSource(item, clientName).filter(
    (part) => part !== "Commander asks",
  );
  return (
    <article
      className="console-detail console-beam-detail"
      aria-labelledby={`${name}-title`}
    >
      <header className="console-detail-head">
        <h2 id={`${name}-title`}>{from} asks</h2>
      </header>
      <p className="console-beam-source">
        {[
          ...source,
          ...(item.since
            ? [`waiting ${formatAgo(new Date(item.since), now)}`]
            : []),
        ].join(" · ")}
      </p>
      <p className="console-beam-ask-text">
        <PullRequestText text={ask} />
      </p>
      {item.detail ? (
        <p className="console-beam-context">
          <PullRequestText text={item.detail} />
        </p>
      ) : null}
      {item.reason ? (
        <p className="console-beam-context">
          <PullRequestText text={item.reason} />
        </p>
      ) : null}
      {item.kind === "task" && onOpenTask ? (
        <button
          type="button"
          className="console-read-more"
          onClick={onOpenTask}
        >
          Open the task
        </button>
      ) : null}
      {item.herdr ? <HerdrAskNote herdr={item.herdr} /> : null}
      {item.herdr?.mode === "permission" ? null : (
        <BeamForm
          item={item}
          ask={ask}
          from={from}
          pending={pending}
          failed={failed}
          onSend={onSend}
          {...(onDone ? { onDone } : {})}
          {...(onDismiss ? { onDismiss } : {})}
          {...(onCopy ? { onCopy } : {})}
        />
      )}
    </article>
  );
}
