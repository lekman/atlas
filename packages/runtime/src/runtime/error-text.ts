/** What a runtime error means for the sidebar, in words and in kind. */
import type { ErrorCode, RuntimeError } from "../types";

/** The sentences the sidebar shows for runtime errors. */
export class ErrorText {
  /**
   * Codes that mean the connector is not usable here at all, as opposed to
   * a failed call. Live data from it is dropped, not kept as last known.
   */
  static readonly unauthorised = new Set<ErrorCode>([
    "needs_reauth",
    "server_not_connected",
    "blocked_by_policy",
    "approval_required",
    "not_in_manifest",
    "selection_required",
    "not_granted",
    "capability_disabled",
    "capability_removed",
    "connect_in_settings",
  ]);

  /** The sentence the sidebar shows for an error from `server`. */
  static describe(error: RuntimeError, server: string): string {
    switch (error.code) {
      case "needs_reauth":
        return `${server} needs reconnecting. Reconnect it in claude.ai Settings → Connectors.`;
      case "connect_in_settings":
        return error.message || `Connect ${server} in Settings.`;
      case "server_not_connected":
        return `${server} isn't connected for you. Add it in claude.ai Settings → Connectors.`;
      case "selection_required":
        return `You have more than one ${server} connector. Pick one in the prompt above the page.`;
      case "not_in_manifest":
        return `${server} is turned off for this page. Allow it from the page's Permissions menu.`;
      case "blocked_by_policy":
        return `Your organisation's policy blocks ${server} here.`;
      case "approval_required":
        return `${server} needs per-call approval, which this page can't request.`;
      case "server_unavailable":
      case "rate_limited":
        return `${server} didn't answer. Showing the last data received; it tries again on the next refresh.`;
      case "tool_error":
        return `${server} reported an error: ${error.message || "no details"}.`;
      case "not_granted":
      case "capability_disabled":
      case "capability_removed":
        return "Live connectors aren't available in this view.";
      default:
        return `${server} returned an unexpected error${error.message ? `: ${error.message}` : ""}.`;
    }
  }
}
