import { Fragment } from "react";

/** What the line at the top of a drawn tool call shows. */
export interface CallLineProps {
  /** The tool's name, such as "Edit". */
  name: string;
  /** What it works on, in one line, such as the file's path. */
  summary: string;
  /** More words after the summary, such as "3 added, 1 removed". */
  detail?: string;
  /** Failed or Running, or null when the call is done. */
  state: string | null;
  /** Whether what it folds is open. */
  open: boolean;
  /** The id of what it folds, while that is open. */
  controls: string;
  /** Reports a press, to open or fold what is under it. */
  onToggle: () => void;
}

/**
 * The one line at the top of an Edit, Write or TodoWrite call in the
 * chat, in the same small monospace line and chevron as any other tool
 * call: "Edit · alerts/yard.toml · 1 added, 1 removed". Its words are its
 * accessible name, so what a screen reader hears is what is on screen. A
 * press opens or folds what the call shows under it. A failed call says
 * Failed in the error colour.
 */
export function CallLine({
  name,
  summary,
  detail,
  state,
  open,
  controls,
  onToggle,
}: CallLineProps) {
  return (
    <button
      type="button"
      className="console-chat-tool-line"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onToggle}
    >
      <span className="console-chat-tool-name">{name}</span>
      {[summary, detail].map((words, i) =>
        words ? (
          // The separator is text between the spans, so the accessible name keeps its spaces.
          // biome-ignore lint/suspicious/noArrayIndexKey: two fixed places.
          <Fragment key={i}>
            {" · "}
            <span className="console-chat-tool-summary">{words}</span>
          </Fragment>
        ) : null,
      )}
      {state ? (
        <>
          {" · "}
          <span className="console-chat-tool-state">{state}</span>
        </>
      ) : null}
    </button>
  );
}
