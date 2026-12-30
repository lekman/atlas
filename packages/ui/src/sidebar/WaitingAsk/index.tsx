import { type CSSProperties, useState } from "react";

import { ActionMenu } from "../ActionMenu";
import { formatTime } from "../format";
import { Icon } from "../Icon";
import { askText, type WaitingItem, waitingSource } from "../waiting/model";

/** One ask in Waiting on you, with what the parent lets the operator do. */
export interface WaitingRow {
  item: WaitingItem;
  /** The client it belongs to, for the colour and the source line. */
  client: { name: string; colour: string };
  /** Opens the task's details; without it the ask is plain text. */
  onOpen?: () => void;
  /** A rule Commander would follow to answer it, in words. */
  rule?: string;
  /**
   * Answered, and still waiting ten minutes later: the time it was answered.
   * The source line then says so, with a warning icon, instead of who asks.
   */
  answeredAt?: string;
  /** Copies a line to discuss the ask in a session. */
  onCopy?: () => void;
  /** Removes the ask as redundant, after the operator confirms. */
  onDismiss?: () => void;
}

/** The props of one ask: the row and the operator's name. */
export interface WaitingAskProps {
  /** The ask and its actions. */
  row: WaitingRow;
  /** The operator's name, as the asks begin with it. */
  operator: string;
}

/** One ask in Waiting on you: a link when it opens, a menu, and a second click to dismiss. */
export function WaitingAsk({ row, operator }: WaitingAskProps) {
  const [confirming, setConfirming] = useState(false);
  const { ask, tooltip } = askText(row.item, operator);
  return (
    <li
      className="wy"
      style={{ "--c": row.client.colour } as CSSProperties}
      title={tooltip || undefined}
    >
      <div className="wy-top">
        {row.onOpen ? (
          <button type="button" className="tlink ask" onClick={row.onOpen}>
            {ask}
          </button>
        ) : (
          <span className="ask">{ask}</span>
        )}
        {(row.onCopy || row.onDismiss) && (
          <ActionMenu
            what={ask}
            actions={askActions(row, () => setConfirming(true))}
          />
        )}
      </div>
      {confirming && row.onDismiss && (
        <DismissConfirm
          onDismiss={row.onDismiss}
          onClose={() => setConfirming(false)}
        />
      )}
      <AskSource row={row} />
      {row.item.detail && <div className="detail-line">{row.item.detail}</div>}
      {row.rule && <div className="rule">Commander's rule: {row.rule}</div>}
    </li>
  );
}

/** The row's menu: Copy reference and Dismiss as redundant, as the row allows. */
function askActions(row: WaitingRow, confirmDismiss: () => void) {
  return [
    ...(row.onCopy
      ? [
          {
            label: "Copy reference",
            icon: "clip" as const,
            onSelect: row.onCopy,
          },
        ]
      : []),
    ...(row.onDismiss
      ? [
          {
            label: "Dismiss as redundant",
            icon: "badc" as const,
            hint: "Removes the ask for good",
            divider: Boolean(row.onCopy),
            onSelect: confirmDismiss,
          },
        ]
      : []),
  ];
}

/** Who asks, or when it was answered with no reply yet. */
function AskSource({ row }: { row: WaitingRow }) {
  return (
    <div className="sub">
      {waitingSource(row.item, row.client.name).map((part, j) =>
        j === 0 && row.answeredAt ? (
          <span key={part} className="late">
            <Icon name="gapc" />
            Answered {formatTime(new Date(row.answeredAt))}, no reply yet
          </span>
        ) : (
          <span key={part} className={j === 0 ? "cust" : undefined}>
            {part}
          </span>
        ),
      )}
    </div>
  );
}

/** The second click before a dismiss, with Keep to step back. */
function DismissConfirm({
  onDismiss,
  onClose,
}: {
  onDismiss: () => void;
  onClose: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would draw a border and a legend inside the row; the group only names the two buttons
    <div className="wy-confirm" role="group" aria-label="Dismiss this ask?">
      <span>Dismiss this ask for good?</span>
      <button
        type="button"
        className="sec-btn"
        onClick={() => {
          onClose();
          onDismiss();
        }}
      >
        Dismiss
      </button>
      <button type="button" className="sec-btn" onClick={() => onClose()}>
        Keep
      </button>
    </div>
  );
}
