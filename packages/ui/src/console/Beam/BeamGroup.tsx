import { formatAgo } from "../../sidebar/format";
import { askText, type WaitingItem } from "../../sidebar/waiting/model";
import { BeamAsks } from "./beam-asks";
import type { BeamRow } from "./types";

/** One system's asks on the Beam list. */
export interface BeamGroupProps {
  /** The system's name, or "Other". */
  name: string;
  /** The system's asks, oldest first. */
  rows: readonly BeamRow[];
  operator: string;
  selectedKey: string | null;
  onSelect(item: WaitingItem): void;
  /** What happened to the last answer to an ask, in a few words, if one was sent. */
  answered(item: WaitingItem): string | null;
  now: Date;
}

/** One system's asks: its name and count, then each ask with who asks, how long it waits and its task. */
export function BeamGroup({
  name,
  rows,
  operator,
  selectedKey,
  onSelect,
  answered,
  now,
}: BeamGroupProps) {
  return (
    <section className="console-group" aria-label={name}>
      <h2 className="console-group-title">
        <span>{name}</span>
        <span className="console-group-count">{rows.length}</span>
      </h2>
      <ul className="console-tasks">
        {rows.map((r) => {
          const key = BeamAsks.key(r.item);
          const sent = answered(r.item);
          return (
            <li
              key={key}
              className="console-task console-beam-ask"
              data-selected={key === selectedKey || undefined}
            >
              <button
                type="button"
                className="console-task-open"
                aria-current={key === selectedKey ? "true" : undefined}
                onClick={() => onSelect(r.item)}
              >
                <span className="console-task-title">
                  {askText(r.item, operator).ask}
                </span>
                <span className="console-task-meta">
                  <span className="console-task-fact">
                    {BeamAsks.asker(r.item)}
                  </span>
                  {r.item.since ? (
                    <span className="console-task-fact">
                      waiting {formatAgo(new Date(r.item.since), now)}
                    </span>
                  ) : null}
                  {r.item.kind === "task" && r.item.title ? (
                    <span
                      className="console-task-fact console-clip"
                      title={r.item.title}
                    >
                      {r.item.title}
                    </span>
                  ) : null}
                  {sent ? (
                    <span className="console-badge" data-tone="moving">
                      {sent}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
