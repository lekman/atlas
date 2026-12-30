import { useId } from "react";

import { Icon } from "../Icon";
import { WaitingAsk, type WaitingRow } from "../WaitingAsk";
import { failedSources } from "../waiting/model";

export type { WaitingRow } from "../WaitingAsk";

/** The props of Waiting on you: the asks, the operator, and what failed. */
export interface WaitingOnYouProps {
  rows: readonly WaitingRow[];
  /** The operator's name, as the asks begin with it. */
  operator: string;
  /**
   * Sources that couldn't be read, each "<source>: <message>". With nothing
   * to list, they say so, so a failed source doesn't read as nothing waiting.
   */
  errors?: readonly string[];
  /**
   * Opens Teach Commander. With it, an icon button takes the count's place
   * and says the count in its name.
   */
  onTeach?: () => void;
}

/**
 * Amber, above the worklist: questions and decisions that wait on the
 * operator. A row opens where the ask is answered, copies its reference, or
 * dismisses it after a second click; the parent decides what each does.
 * Absent when nothing waits.
 */
export function WaitingOnYou({
  rows,
  operator,
  errors,
  onTeach,
}: WaitingOnYouProps) {
  const heading = useId();
  if (!rows.length) {
    const failed = failedSources(errors);
    if (!failed.length) return null;
    return (
      <div className="note" title={errors?.join("\n")}>
        Couldn't check everything that waits on you: {failed.join(", ")}.
      </div>
    );
  }
  return (
    <section className="waiting" aria-labelledby={heading}>
      <div className="wy-h" id={heading}>
        Waiting on you
        {onTeach ? (
          <button
            type="button"
            className="teach"
            aria-label={`Teach Commander, ${rows.length} waiting`}
            title="Teach Commander your answers"
            onClick={onTeach}
          >
            <Icon name="teach" />
          </button>
        ) : (
          <span className="n">{rows.length}</span>
        )}
      </div>
      <ul>
        {rows.map((row, i) => (
          <WaitingAsk
            key={row.item.ref ?? row.item.id ?? `${row.item.kind}-${i}`}
            row={row}
            operator={operator}
          />
        ))}
      </ul>
    </section>
  );
}
