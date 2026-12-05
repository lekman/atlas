import type { Runtime } from "@atlas/runtime";
import { useState } from "react";

import { FailureWords } from "./failure-words";
import { TerminalSend } from "./terminal-send";

/** How the last message to a terminal went, shown under that terminal. */
export interface TerminalResult {
  address: string;
  text: string;
  tone: "ok" | "bad";
}

/**
 * Messages sent to an agent's terminal through the dashboard host's
 * `herdr_send`, which pastes the text and presses Enter. The host sends
 * while the agent is idle, done or working, and says why when it refuses.
 * One message is on its way at a time. Every send ends in a result: sent,
 * refused with the reason, or no answer within `TerminalSend.WAIT`, so
 * Send never waits for ever. `sent` hears each message that went.
 */
export function useTerminalSend(runtime: Runtime, sent: () => void = () => {}) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<TerminalResult | null>(null);
  /** Sends the message; resolves true once the host has typed it. */
  const send = async (address: string, text: string): Promise<boolean> => {
    const message = text.trim();
    if (!message || pending) return false;
    setResult(null);
    setPending(address);
    try {
      const answer = await TerminalSend.within(
        runtime.call(
          "host:dashboard",
          "herdr_send",
          { address, text: message },
          { cache: false },
        ),
        TerminalSend.WAIT,
      );
      const outcome = TerminalSend.outcome(answer);
      if (outcome.sent !== true) {
        // A host that ran out of time may have typed it; that is never "Not sent".
        const unsure = outcome.sent === "unsure" && { code: "upstream_error" };
        setResult({
          address,
          tone: "bad",
          text: FailureWords.notSent({ ...unsure, message: outcome.reason }),
        });
        return false;
      }
      setResult({ address, tone: "ok", text: `Sent to ${address}.` });
      sent();
      return true;
    } catch (err) {
      const error = err as { code?: string; message?: string };
      setResult({ address, tone: "bad", text: FailureWords.notSent(error) });
      return false;
    } finally {
      setPending(null);
    }
  };
  return {
    /** The terminal a message is on its way to. */
    pending,
    result,
    /** Forgets the last result, as when another agent is opened. */
    clearResult: () => setResult(null),
    send,
  };
}
