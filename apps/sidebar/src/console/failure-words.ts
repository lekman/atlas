// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describeError, type RuntimeError } from "@atlas/runtime";

/** What a feed holds, as far as its words need: its data, its error in words, and the runtime's failure. */
export interface FeedReading {
  data: unknown;
  error: { text: string } | null;
  failure: { code: string } | null;
}

/** The words the console shows when a read or a request fails. */
export class FailureWords {
  /**
   * Why a dashboard-host read shows nothing, in words, when it has no copy:
   * the host's own error, or, for the errors the feed keeps quiet, what they
   * mean here. `what` names the read: "the log", "the agent list". `late`
   * says the read has gone unanswered too long.
   */
  static feed(feed: FeedReading, late: boolean, what: string): string | null {
    if (feed.error) return feed.error.text;
    if (feed.data) return null;
    if (feed.failure)
      return feed.failure.code === "server_not_connected" ||
        feed.failure.code === "not_granted"
        ? `${what[0]!.toUpperCase()}${what.slice(1)} comes from the dashboard server on your Mac. This device can't reach it, and no copy is stored yet; open the console on the Mac once.`
        : describeError(feed.failure as RuntimeError, "The dashboard server");
    return late
      ? `The dashboard server hasn't answered yet. If this stays, its copy on this device may need updating to read ${what}.`
      : null;
  }

  /** The host's own error, else `unreachable` when the read failed and nothing is shown. */
  static orUnreachable(feed: FeedReading, unreachable: string): string | null {
    return (
      feed.error?.text ?? (feed.failure && !feed.data ? unreachable : null)
    );
  }

  /** Why the host refused a request, without a closing full stop. */
  static refused(error: { message?: string } | null | undefined): string {
    return (error?.message || "the dashboard host refused it").replace(
      /[.\s]+$/,
      "",
    );
  }

  /**
   * A message Herdr held because someone is typing in the terminal. The
   * host stopped it, so nothing went; `again` says how to send it again.
   */
  static held(reason: string, again: string): string {
    return `Waiting: ${FailureWords.refused({ message: reason })}. Nothing was sent; ${again} when they stop.`;
  }

  /**
   * What a failed line to a terminal means. The dashboard host refuses
   * before it types anything, so a refusal is "Not sent". When the host
   * stopped answering or the answer was lost, the line may have gone.
   */
  static notSent(error: { code?: string; message?: string }): string {
    if (error.code === "timeout")
      return "No answer came back in time, so it may have been sent. Check the screen before you send it again.";
    const unclear =
      error.code === "upstream_error" || error.code === "server_unavailable";
    return unclear
      ? `It may have been sent, and no answer came back: ${FailureWords.refused(error)}. Check the screen before you send it again.`
      : `Not sent: ${FailureWords.refused(error)}.`;
  }
}
