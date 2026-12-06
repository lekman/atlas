import { useId, useState } from "react";

import { ChatItems } from "../chat-items";
import { FileCalls } from "../file-calls";
import { CallLine } from "./CallLine";
import { CallResult } from "./CallResult";
import { CodeBlock } from "./CodeBlock";

/** What a Write call in the chat shows. */
export interface FileWriteProps {
  /** The tool's name: Write. */
  name: string;
  /** The file, from the terminal's folder when it is inside it. */
  path: string;
  /** The new content of the file: all of it, or its start when `cut`. */
  content: string;
  /** The language its extension names, when the chat colours it; otherwise null. */
  language: string | null;
  /** Whether the host sent only the start of the content. */
  cut: boolean;
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether it still runs. */
  running: boolean;
  /** Whether its result is an error. */
  failed: boolean;
}

/**
 * A Write call as the file it writes: a line with the path and how many
 * lines it holds, and under it the new content as a code block, coloured
 * in the language the file's extension names. A file longer than
 * `FileCalls.FOLD_LINES` lines shows its start and a Show all button, as
 * a command's output does. A file the host cut short shows the lines it
 * sent, "first 1500 lines", and says the rest was left out. A failed call
 * says Failed and shows the error.
 */
export function FileWrite({
  name,
  path,
  content,
  language,
  cut,
  output,
  running,
  failed,
}: FileWriteProps) {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const id = useId();
  // Folded by the same lines as its size: a newline at the end is no line of its own.
  const clipped = ChatItems.clip(
    content.replace(/\n$/, ""),
    FileCalls.FOLD_LINES,
  );
  const size = FileCalls.size(content);
  const state = failed ? "Failed" : running ? "Running" : null;
  return (
    <div className="console-chat-tool" data-failed={failed || undefined}>
      <CallLine
        name={name}
        summary={path}
        detail={cut ? `first ${size}` : size}
        state={state}
        open={open}
        controls={id}
        onToggle={() => setOpen(!open)}
      />
      {open ? (
        <div className="console-chat-tool-detail" id={id}>
          <CodeBlock code={all ? content : clipped.shown} language={language} />
          {clipped.hidden > 0 ? (
            <button
              type="button"
              className="console-secondary console-chat-more"
              onClick={() => setAll(!all)}
            >
              {all ? "Show less" : `Show all (${clipped.hidden} more lines)`}
            </button>
          ) : null}
          {cut ? (
            <p className="console-note">
              This file is too long to send whole, so only its start shows.
            </p>
          ) : null}
          {failed ? <CallResult output={output} /> : null}
        </div>
      ) : null}
    </div>
  );
}
