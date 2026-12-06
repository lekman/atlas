/** What a failed call's error shows. */
export interface CallResultProps {
  /** The error the call returned, or null when the host sent none. */
  output: string | null;
}

/**
 * The error a failed Edit, Write or TodoWrite call returned, under the
 * word Error in the error colour, the same coral as a failed tool line,
 * in the monospace face. A call whose error the host did not send says so.
 */
export function CallResult({ output }: CallResultProps) {
  return (
    <div className="console-chat-call-error">
      <p className="console-chat-tool-label">Error</p>
      {output === null ? (
        <p className="console-note">No error text was read.</p>
      ) : (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide box must be reachable by keyboard to scroll it.
        <pre className="console-chat-tool-text" tabIndex={0}>
          {output}
        </pre>
      )}
    </div>
  );
}
