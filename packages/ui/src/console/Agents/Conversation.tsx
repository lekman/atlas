import { useState } from "react";

import { formatAgo } from "../../sidebar/format";
import { ConsoleMenu } from "../ConsoleMenu";
import type { HerdrEntry } from "../herdr";

export interface HerdrConversationProps {
  /** The conversation, oldest first as the host reads it, or null before it answered. */
  entries: readonly HerdrEntry[] | null;
  /** The terminal it comes from, such as "server/t11". */
  address: string;
  /** Why the conversation is missing or old, in words. */
  note?: string | null;
  now: Date;
}

/** Steps shown on one page. */
export const CONVERSATION_PAGE_SIZE = 6;

const badgeOf = (
  entry: HerdrEntry,
): { word: string; tone: "moving" | "waiting" | "done" } => {
  switch (entry.role) {
    case "user":
      return { word: "You", tone: "moving" };
    case "assistant":
      return { word: "Agent", tone: "done" };
    case "summary":
      return { word: "Summary", tone: "waiting" };
    default:
      return { word: entry.tool || "Tool", tone: "waiting" };
  }
};

/**
 * The Claude conversation behind an agent's Herdr terminal, newest first:
 * what was typed to it, what it answered, and, when the filter asks, each
 * tool call in one line. It replaces the messages the agent sent Atlas,
 * because the transcript is what the agent actually did. A step opens in
 * place to show all of its text. Six show at a time; Newer and Older page
 * through the rest.
 */
export function HerdrConversation({
  entries,
  address,
  note = null,
  now,
}: HerdrConversationProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [showTools, setShowTools] = useState(false);
  // Each step's id: its time, role and how many such steps came before it,
  // counted oldest first, so it stays the same when newer steps arrive.
  const seen = new Map<string, number>();
  const list = (entries ?? [])
    .map((entry) => {
      const base = `${entry.at}:${entry.role}`;
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return { entry, id: `${base}:${n}` };
    })
    .reverse();
  const tools = list.filter(({ entry }) => entry.role === "tool").length;
  const all = list.filter(
    ({ entry }) => (showTools || entry.role !== "tool") && entry.text.trim(),
  );
  const pages = Math.max(1, Math.ceil(all.length / CONVERSATION_PAGE_SIZE));
  const at = Math.min(page, pages - 1);
  const shown = all.slice(
    at * CONVERSATION_PAGE_SIZE,
    (at + 1) * CONVERSATION_PAGE_SIZE,
  );

  return (
    <section className="console-detail-section" aria-label="Conversation">
      <div className="console-label-row">
        <h3 className="console-label">Conversation · {address}</h3>
        <ConsoleMenu
          label="Filter"
          name="the conversation"
          icon="filter"
          buttonClassName="console-chip console-icon-chip"
          items={[
            {
              label: `Show tool calls (${tools})`,
              checked: showTools,
              onSelect: () => {
                setPage(0);
                setShowTools(!showTools);
              },
            },
          ]}
        />
      </div>
      {note ? <p className="console-note">{note}</p> : null}
      {entries === null ? (
        note ? null : (
          <p className="console-note">Reading the conversation…</p>
        )
      ) : shown.length === 0 ? (
        <p className="console-note">Nothing said in this session yet.</p>
      ) : (
        <ul className="console-agent-feed">
          {shown.map(({ entry, id }) => {
            const key = id;
            const badge = badgeOf(entry);
            const expanded = open === key;
            return (
              <li key={key}>
                <button
                  type="button"
                  className="console-agent-feed-item"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : key)}
                >
                  <span className="console-agent-feed-meta">
                    <span className="console-badge" data-tone={badge.tone}>
                      {badge.word}
                    </span>
                    <span className="console-task-fact">
                      {formatAgo(new Date(entry.at), now)}
                    </span>
                  </span>
                  <span
                    className="console-agent-feed-text"
                    data-expanded={expanded || undefined}
                  >
                    {entry.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 ? (
        <nav className="console-pager" aria-label="Conversation pages">
          <button
            type="button"
            className="console-secondary"
            aria-disabled={at === 0 || undefined}
            onClick={() => at > 0 && setPage(at - 1)}
          >
            Newer
          </button>
          <span className="console-pager-count" aria-live="polite">
            {at * CONVERSATION_PAGE_SIZE + 1}–
            {Math.min(all.length, (at + 1) * CONVERSATION_PAGE_SIZE)} of{" "}
            {all.length}
          </span>
          <button
            type="button"
            className="console-secondary"
            aria-disabled={at >= pages - 1 || undefined}
            onClick={() => at < pages - 1 && setPage(at + 1)}
          >
            Older
          </button>
        </nav>
      ) : null}
    </section>
  );
}
