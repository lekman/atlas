import type { Runtime } from "@atlas/runtime";
import { useState } from "react";

import { FailureWords } from "./failure-words";

/** How the last line to a terminal went, shown under that terminal. */
export interface TerminalResult {
  address: string;
  text: string;
  tone: "ok" | "bad";
}

/**
 * Lines sent to an agent's terminal through the dashboard host's
 * `herdr_send`, which types the line and presses Enter. The host sends
 * only once the agent's turn is over, and says so when it refuses. One
 * line is on its way at a time; `sent` hears each line that went.
 */
export function useTerminalSend(runtime: Runtime, sent: () => void = () => {}) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<TerminalResult | null>(null);
  /** Sends the line; resolves true once the host has typed it. */
  const send = async (address: string, text: string): Promise<boolean> => {
    const line = text.trim();
    if (!line || pending) return false;
    setResult(null);
    setPending(address);
    try {
      await runtime.call(
        "host:dashboard",
        "herdr_send",
        { address, text: line },
        { cache: false },
      );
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
    /** The terminal a line is on its way to. */
    pending,
    result,
    /** Forgets the last result, as when another agent is opened. */
    clearResult: () => setResult(null),
    send,
  };
}
