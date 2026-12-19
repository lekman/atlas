// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import { beamKey, QuestionDrafts } from "@atlas/ui/console";
import type { AskAnswer, WaitingItem } from "@atlas/ui/sidebar";
import { type Dispatch, type SetStateAction, useState } from "react";

import type { Commander } from "../useCommander";
import { FailureWords } from "./failure-words";
import { HerdrReply } from "./herdr-reply";
import { TerminalSend } from "./terminal-send";

/**
 * Answering an ask from Beam. A Herdr ask is answered in its terminal and
 * the terminals are read again; any other goes to Commander, and the list
 * comes back once Commander has it. A sent answer closes its ask; a failed
 * one says why and leaves it open. A message to a holding agent counts as
 * sent only when the host's answer says so, because a refusal can come
 * back as text and a send that ran out of time may not have typed it.
 * `answer` resolves whether it went out, so the Map's Beams can move on.
 */
export function useBeamAnswer(
  runtime: Runtime,
  commander: Commander,
  setSelected: Dispatch<SetStateAction<string | null>>,
  herdrChanged: () => void,
) {
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const close = (key: string) =>
    setSelected((open) => (open === key ? null : open));
  const answer = (item: WaitingItem, given: AskAnswer): Promise<boolean> => {
    const key = beamKey(item);
    setFailed(null);
    setPending(key);
    const herdr = HerdrReply.call(item, given);
    if (herdr)
      return runtime
        .call("host:dashboard", herdr.tool, herdr.args, { cache: false })
        .then((reply) => {
          setPending(null);
          const outcome =
            herdr.tool === "herdr_send"
              ? TerminalSend.outcome(reply)
              : { sent: true as const };
          if (outcome.sent === "held") {
            setFailed(FailureWords.held(outcome.reason, "answer again"));
            return false;
          }
          if (outcome.sent !== true) {
            // A host that ran out of time may have typed it; that is never "Not sent".
            const unsure = outcome.sent === "unsure" && {
              code: "upstream_error",
            };
            setFailed(
              FailureWords.notSent({ ...unsure, message: outcome.reason }),
            );
            return false;
          }
          // Sent and confirmed: the same question asked again must start empty.
          if (item.herdr) QuestionDrafts.forget(item.herdr.address);
          close(key);
          herdrChanged();
          return true;
        })
        .catch((err: { code?: string; message?: string }) => {
          setPending(null);
          setFailed(FailureWords.notSent(err));
          return false;
        });
    return commander
      .answer(item, given)
      .then((ok) => {
        setPending(null);
        // Once Commander has it, the list comes back; nothing moves before.
        if (ok) close(key);
        else
          setFailed(commander.error ?? "The answer was not sent. Try again.");
        return ok;
      })
      .catch(() => {
        setPending(null);
        setFailed("The answer was not sent. Try again.");
        return false;
      });
  };
  return {
    /** The key of the ask an answer is on its way for. */
    pending,
    failed,
    setFailed,
    answer,
  };
}
