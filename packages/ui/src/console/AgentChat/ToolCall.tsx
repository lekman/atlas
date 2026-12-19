// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useId, useState } from "react";

import { ChatItems } from "../chat-items";

/** What one tool call in the chat shows. */
export interface ToolCallProps {
  /** The tool's name, such as "Bash". */
  name: string;
  /** What the call does, in one line, such as "Run the tests". */
  summary: string;
  /** Its input as indented JSON, or null when the host sent none. */
  input: string | null;
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether its result is an error. */
  failed: boolean;
  /** Whether it still runs; a call with no output that does not run has an output the host did not send. */
  running?: boolean;
  /** Whether it starts open, for stories. */
  startOpen?: boolean;
}

/** An input or an output, in its own box that scrolls sideways and can be reached by keyboard to scroll it. */
function Text({ children }: { children: string }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide box must be reachable by keyboard to scroll it.
    <pre className="console-chat-tool-text" tabIndex={0}>
      {children}
    </pre>
  );
}

/**
 * One tool call, folded to a single line: the tool's name and what it
 * does, "Bash · Run the tests". Open, it shows the call's input and its
 * output in the monospace face. A long output shows its first
 * `ChatItems.CLIP_LINES` lines and a Show all button. A failed call says
 * Failed in the error colour, the same red family as every error, and a
 * call with no output yet says Running.
 */
export function ToolCall({
  name,
  summary,
  input,
  output,
  failed,
  running = output === null,
  startOpen = false,
}: ToolCallProps) {
  const [open, setOpen] = useState(startOpen);
  const [all, setAll] = useState(false);
  const id = useId();
  const clipped = output === null ? null : ChatItems.clip(output);
  const state = failed ? "Failed" : running ? "Running" : null;
  return (
    <div className="console-chat-tool" data-failed={failed || undefined}>
      <button
        type="button"
        className="console-chat-tool-line"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={[name, summary, state].filter(Boolean).join(" · ")}
        onClick={() => setOpen(!open)}
      >
        <span className="console-chat-tool-name">{name}</span>
        {summary ? (
          <span className="console-chat-tool-summary"> · {summary}</span>
        ) : null}
        {state ? (
          <span className="console-chat-tool-state"> · {state}</span>
        ) : null}
      </button>
      {open ? (
        <div className="console-chat-tool-detail" id={id}>
          {input ? (
            <>
              <p className="console-chat-tool-label">Input</p>
              <Text>{input}</Text>
            </>
          ) : null}
          <p className="console-chat-tool-label">Output</p>
          {clipped === null ? (
            <p className="console-note">
              {running ? "No output yet." : "No output was read."}
            </p>
          ) : (
            <>
              <Text>{all ? (output ?? "") : clipped.shown}</Text>
              {clipped.hidden > 0 ? (
                <button
                  type="button"
                  className="console-secondary console-chat-more"
                  onClick={() => setAll(!all)}
                >
                  {all
                    ? "Show less"
                    : `Show all (${clipped.hidden} more lines)`}
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
