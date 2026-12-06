import type { DiffRow } from "../line-diff";

/** What a diff in the chat shows. */
export interface DiffLinesProps {
  /** The rows to draw, as `LineDiff.rows` gives them. */
  rows: readonly DiffRow[];
}

/** The mark at the start of each kind of line, as a unified diff writes it. */
const MARK = { same: " ", added: "+", removed: "-" } as const;

/**
 * A unified diff in the monospace face. Each line starts with its mark,
 * + for added, - for removed and a space for unchanged, so the colour is
 * never the only sign of a change: added lines are tinted mint and
 * removed lines coral, the theme's done and error hues, and the text on
 * them stays the chat's text colour. A run of unchanged lines left out
 * reads as one line that says how many. A wide diff scrolls sideways and
 * can be reached by keyboard to scroll it.
 */
export function DiffLines({ rows }: DiffLinesProps) {
  return (
    <pre
      className="console-chat-diff"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide diff must be reachable by keyboard to scroll it.
      tabIndex={0}
    >
      {rows.map((row, i) =>
        row.kind === "skipped" ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the rows of one diff never move.
          <span key={i} className="console-chat-diff-line" data-kind="skipped">
            {`⋯ ${row.count} unchanged ${row.count === 1 ? "line" : "lines"}`}
          </span>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: the rows of one diff never move.
          <span key={i} className="console-chat-diff-line" data-kind={row.kind}>
            <span className="console-chat-diff-mark">{MARK[row.kind]}</span>
            {row.text}
          </span>
        ),
      )}
    </pre>
  );
}
