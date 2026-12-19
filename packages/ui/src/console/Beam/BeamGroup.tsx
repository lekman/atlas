// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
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
  /** Completes an ask's task today; Done shows on each ask `canDone` accepts. */
  onDone?(item: WaitingItem): void;
  /** Whether an ask can be marked done: an ask that is a task in the task database. */
  canDone?(item: WaitingItem): boolean;
  /** The key of the ask being marked done now, or null; every Done waits while one runs. */
  completing?: string | null;
  now: Date;
}

/**
 * One system's asks: its name and count, then each ask with who asks, how
 * long it waits and its task. An ask that is a task has Done beside it,
 * for an ask the reader already did, so it can be closed without opening.
 */
export function BeamGroup({
  name,
  rows,
  operator,
  selectedKey,
  onSelect,
  answered,
  onDone,
  canDone,
  completing = null,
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
              {onDone && canDone?.(r.item) ? (
                <span className="console-task-side">
                  <button
                    type="button"
                    className="console-chip"
                    aria-disabled={completing !== null || undefined}
                    aria-label={`Done: ${askText(r.item, operator).ask}`}
                    title="I have done this: complete the task today"
                    onClick={() => completing === null && onDone(r.item)}
                  >
                    Done
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
