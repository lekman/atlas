import type { RequestAction } from "@atlas/ui/sidebar";

/**
 * What to do with a request the local server did not take: queue it in the
 * phone inbox, keep its record as failed with a summary, or drop the record
 * and show an error over the page.
 */
export type Refusal =
  | { kind: "inbox" }
  | { kind: "failed"; summary: string }
  | { kind: "error"; message: string };

/** What the sidebar says when a Commander request could not be sent. */
export class CommanderFailures {
  /** The summary when this view has no way to send a request. */
  static readonly NO_ROUTE =
    "Not sent: this view has neither the local server nor the Cloudflare connector.";

  /** The summary of a request the phone inbox did not take, by the error's code. */
  static queued(err: unknown): string {
    const code = (err as { code?: string }).code;
    return code === "server_not_connected" ||
      code === "not_granted" ||
      code === "not_in_manifest"
      ? "Not sent: allow the Cloudflare connector for this page, then try again."
      : `Not sent (${code || "unknown error"}). Try again.`;
  }

  /** What to do with a request the local server refused, by the error's code and the request's action. */
  static refused(err: unknown, action: RequestAction): Refusal {
    const { code, message } = err as { code?: string; message?: string };
    if (code === "server_not_connected") return { kind: "inbox" };
    const switchedOff = code === "not_in_manifest" || code === "not_granted";
    // An answer keeps its record, so the form says why it wasn't sent.
    if (action === "answer" && switchedOff)
      return {
        kind: "failed",
        summary:
          code === "not_in_manifest"
            ? "Not sent: this page can't answer yet. Quit Claude (Cmd+Q), reopen it, allow it, and send again."
            : 'Not sent: answering works in the Claude desktop app on your Mac, with the local "dashboard" server running.',
      };
    if (switchedOff)
      return {
        kind: "error",
        message:
          code === "not_in_manifest"
            ? "Commander requests aren't switched on for this page yet: quit Claude (Cmd+Q) and reopen it, then allow them."
            : 'Commander requests work in the Claude desktop app on your Mac, with the local "dashboard" server running.',
      };
    return {
      kind: "failed",
      summary:
        code === "tool_error"
          ? `Not sent: ${message || "the local server refused"}${
              action === "answer" &&
              /unknown tool|not found/i.test(message ?? "")
                ? ". The local server is older than this page: quit Claude (Cmd+Q) and reopen it."
                : ""
            }`
          : `Couldn't confirm it was sent (${code || "unknown error"}). Check Commander before sending again.`,
    };
  }
}
