// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import { useState } from "react";

import { Attachments } from "@atlas/ui/console";

import { FailureWords } from "./failure-words";
import { TerminalSend } from "./terminal-send";
import { UploadFiles } from "./upload-files";

/** How the last message to a terminal went, shown under that terminal. */
export interface TerminalResult {
  address: string;
  text: string;
  /** `wait`: Herdr held it while someone typed in the terminal, and Retry sends it again. */
  tone: "ok" | "bad" | "wait";
}

/**
 * Messages sent to an agent's terminal through the dashboard host's
 * `herdr_send`, which pastes the text and presses Enter. The host sends
 * while the agent is idle, done or working, and says why when it refuses.
 * One message is on its way at a time. Every send ends in a result: sent,
 * refused with the reason, or no answer within `TerminalSend.WAIT`, so
 * Send never waits for ever. `sent` hears each message that went.
 * Attached files go first, in one `herdr_upload` call that writes them
 * beside the agent, and the message then names each with an `@path`
 * mention, so Claude Code reads it. Files that could not go stop the
 * message, which stays in the box with them.
 */
export function useTerminalSend(
  runtime: Runtime,
  sent: () => void = () => undefined,
) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<TerminalResult | null>(null);
  /** Writes the files beside the agent; their paths, or null once the reason is shown. */
  const upload = async (address: string, files: readonly File[]) => {
    const answer = await TerminalSend.within(
      runtime.call(
        "host:dashboard",
        "herdr_upload",
        { address, files: await UploadFiles.encode(files) },
        { cache: false },
      ),
      UploadFiles.WAIT,
    );
    const paths = UploadFiles.paths(answer, files.length);
    if (!paths) {
      const said = typeof answer === "string" ? answer.trim() : "";
      const reason = said || "the dashboard host did not say where they went";
      setResult({
        address,
        tone: "bad",
        text: `Not sent: the files did not go: ${reason}.`,
      });
    }
    return paths;
  };
  /** Sends the message and its files; resolves true once the host has typed it. */
  const send = async (
    address: string,
    text: string,
    files: readonly File[] = [],
  ): Promise<boolean> => {
    if ((!text.trim() && !files.length) || pending) return false;
    setResult(null);
    setPending(address);
    try {
      const paths = files.length ? await upload(address, files) : [];
      if (!paths) return false;
      const message = Attachments.mention(text, paths);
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
      if (outcome.sent === "held") {
        const text = FailureWords.held(outcome.reason, "press Retry");
        setResult({ address, tone: "wait", text });
        return false;
      }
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
