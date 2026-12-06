import { useState } from "react";

import { ChatItems } from "../chat-items";
import { Markdown } from "./Markdown";

/** What a local command's output in the chat shows. */
export interface CommandOutputProps {
  /** What the command printed. */
  text: string;
  /** stderr for an error, stdout otherwise. */
  stream: "stdout" | "stderr";
  /** Whether it is drawn as Markdown, as /context's tables and headings are. */
  markdown: boolean;
}

/**
 * What a local slash command printed, in a block in the monospace face
 * under the command, as the terminal prints it. Output in Markdown is
 * drawn as Markdown, so /context's tables are tables. An error says
 * Error above it in the error colour, the same coral as a failed tool
 * call. A long output shows its first `ChatItems.CLIP_LINES` lines and a
 * Show all button, as a tool's output does.
 */
export function CommandOutput({ text, stream, markdown }: CommandOutputProps) {
  const [all, setAll] = useState(false);
  const clipped = ChatItems.clip(text);
  const shown = all ? text : clipped.shown;
  return (
    <div className="console-chat-command-output" data-stream={stream}>
      <p className="console-chat-tool-label">
        {stream === "stderr" ? "Error" : "Output"}
      </p>
      {markdown ? (
        <Markdown text={shown} />
      ) : (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide box must be reachable by keyboard to scroll it.
        <pre className="console-chat-tool-text" tabIndex={0}>
          {shown}
        </pre>
      )}
      {clipped.hidden > 0 ? (
        <button
          type="button"
          className="console-secondary console-chat-more"
          onClick={() => setAll(!all)}
        >
          {all ? "Show less" : `Show all (${clipped.hidden} more lines)`}
        </button>
      ) : null}
    </div>
  );
}
