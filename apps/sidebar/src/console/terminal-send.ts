/** How one message to a terminal went, from the host's answer. */
export type SendOutcome = { sent: true } | { sent: false; reason: string };

/** The error a send gives when the host does not answer in time. */
export const SEND_TIMED_OUT = { code: "timeout" } as const;

/**
 * What the host's answer to `herdr_send` means, and how long the console
 * waits for it. The host answers `{ sent: true }` once `hc send` has typed
 * the message; anything else did not go, even when the call itself
 * resolved, as a tool error passed back as text does.
 */
export class TerminalSend {
  /**
   * How long a send waits for the host, in milliseconds. The host gives
   * `hc get` 10 seconds and `hc send` 15, so 40 is past both.
   */
  static readonly WAIT = 40_000;

  /** Whether the answer says the message went, and why not when it did not. */
  static outcome(answer: unknown): SendOutcome {
    if ((answer as { sent?: unknown } | null)?.sent === true)
      return { sent: true };
    const said = typeof answer === "string" ? answer.trim() : "";
    return {
      sent: false,
      reason: said || "the dashboard host did not say the message went",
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
