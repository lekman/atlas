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
  const send = (address: string, text: string) => {
    const line = text.trim();
    if (!line || pending) return;
    setResult(null);
    setPending(address);
    runtime
      .call(
        "host:dashboard",
        "herdr_send",
        { address, text: line },
        { cache: false },
      )
      .then(() => {
        setResult({ address, tone: "ok", text: `Sent to ${address}.` });
        sent();
      })
      .catch((err: { message?: string }) =>
        setResult({
          address,
          tone: "bad",
          text: `Not sent: ${FailureWords.refused(err)}.`,
        }),
      )
      .finally(() => setPending(null));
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
