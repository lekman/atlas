// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useId, useState } from "react";

import type { FileEditChange } from "../file-change";
import { FileCalls } from "../file-calls";
import { CallLine } from "./CallLine";
import { CallResult } from "./CallResult";
import { DiffLines } from "./DiffLines";

/** What an Edit or MultiEdit call in the chat shows. */
export interface FileEditProps {
  /** The tool's name: Edit or MultiEdit. */
  name: string;
  /** The file, from the terminal's folder when it is inside it. */
  path: string;
  /** Each change the call makes, as a diff. */
  changes: readonly FileEditChange[];
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether it still runs. */
  running: boolean;
  /** Whether its result is an error, such as a text that was not found. */
  failed: boolean;
}

/**
 * An Edit or MultiEdit call as the change it makes: a line with the
 * file and how many lines it adds and removes, "3 added, 1 removed", and under it a
 * unified diff of each change with three unchanged lines around it. A
 * MultiEdit names each change, "Change 2 of 3". A long diff shows its
 * first `FileCalls.FOLD_LINES` rows and a Show all button. A failed call
 * says Failed, and shows the error under the diff it tried to make. A
 * change the host cut short says so in its label and under its diff,
 * since the diff then ends early and its last lines may not match.
 */
export function FileEdit({
  name,
  path,
  changes,
  output,
  running,
  failed,
}: FileEditProps) {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const id = useId();
  const { added, removed } = FileCalls.counts(changes);
  const folded = FileCalls.fold(
    changes,
    all ? Number.POSITIVE_INFINITY : undefined,
  );
  const state = failed ? "Failed" : running ? "Running" : null;
  const cut = changes.some((change) => change.cut);
  return (
    <div className="console-chat-tool" data-failed={failed || undefined}>
      <CallLine
        name={name}
        summary={path}
        detail={`${added} added, ${removed} removed${cut ? ", cut short" : ""}`}
        state={state}
        open={open}
        controls={id}
        onToggle={() => setOpen(!open)}
      />
      {open ? (
        <div className="console-chat-tool-detail" id={id}>
          {changes.map((change, i) =>
            folded.rows[i]?.length ? (
              <div key={i} className="console-chat-diff-change">
                {changes.length > 1 || change.everyMatch || change.cut ? (
                  <p className="console-chat-tool-label">
                    {[
                      changes.length > 1
                        ? `Change ${i + 1} of ${changes.length}`
                        : null,
                      change.everyMatch ? "Every match" : null,
                      change.cut ? "Cut short" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
                <DiffLines rows={folded.rows[i]} />
                {change.cut ? (
                  <p className="console-note">
                    This change is too long to send whole. The diff shows the
                    start of the old and the new text, so its last lines may
                    show as added or removed when they are not.
                  </p>
                ) : null}
              </div>
            ) : null,
          )}
          {folded.hidden > 0 || all ? (
            <button
              type="button"
              className="console-secondary console-chat-more"
              onClick={() => setAll(!all)}
            >
              {all ? "Show less" : `Show all (${folded.hidden} more lines)`}
            </button>
          ) : null}
          {failed ? <CallResult output={output} /> : null}
        </div>
      ) : null}
    </div>
  );
}
