/** How one message to a terminal went, from the host's answer. */
export type SendOutcome =
  | { sent: true }
  | { sent: false; reason: string }
  | { sent: "unsure"; reason: string }
  | { sent: "held"; reason: string };

/** The error a send gives when the host does not answer in time. */
export const SEND_TIMED_OUT = { code: "timeout" } as const;

/**
 * What the host's answer to `herdr_send` means, and how long the console
 * waits for it. The host answers `{ sent: true }` once `hc send` has typed
 * the message, and `{ unsure: true }` when `hc send` ran out of time and
 * the message may have gone. `{ held: true }` is a message Herdr held
 * because someone is typing in the terminal; the host stopped it, so
 * nothing went. Any other answer did not go, even when the call itself
 * resolved, as a tool error passed back as text does.
 */
export class TerminalSend {
  /**
   * How long a send waits for the host, in milliseconds. The host gives
   * `hc get` 10 seconds and `hc send` 15, so 40 is past both.
   */
  static readonly WAIT = 40_000;

  /** Whether the answer says the message went, may have gone, or did not, and why. */
  static outcome(answer: unknown): SendOutcome {
    const doc = answer as {
      sent?: unknown;
      unsure?: unknown;
      held?: unknown;
      reason?: unknown;
    };
    const said =
      typeof doc?.reason === "string" && doc.reason.trim()
        ? doc.reason.trim()
        : null;
    if (doc?.sent === true) return { sent: true };
    if (doc?.held === true)
      return {
        sent: "held",
        reason: said ?? "someone is typing in that terminal",
      };
    if (doc?.unsure === true)
      return {
        sent: "unsure",
        reason: said ?? "the dashboard host ran out of time",
      };
    const words = typeof answer === "string" ? answer.trim() : "";
    return {
      sent: false,
      reason: words || "the dashboard host did not say the message went",
    };
  }

  /** The call's answer, or a rejection with `SEND_TIMED_OUT` after `ms` milliseconds. */
  static within<T>(call: Promise<T>, ms: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(SEND_TIMED_OUT), ms);
    });
    return Promise.race([call, late]).finally(() => clearTimeout(timer));
  }
}
