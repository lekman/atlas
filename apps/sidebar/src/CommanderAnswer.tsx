// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  AskForm,
  answerOptions,
  askKey,
  askReference,
  askText,
  DISMISS_CHOICE,
  type WaitingItem,
} from "@atlas/ui/sidebar";

import { AskAnswer } from "./ask-answer";
import type { Commander } from "./useCommander";

/** What the answer form for an ask needs: the ask, Commander, and what to do after. */
export interface CommanderAnswerProps {
  /** The ask that waits on the operator. */
  item: WaitingItem;
  commander: Commander;
  /** The operator's name, as asks addressed to them begin with it. */
  operator: string;
  /**
   * Called a second after an answer was sent, unless sending failed, so the
   * view can go back to where it was opened. A view already closed by then
   * ignores it.
   */
  onAnswered?: () => void;
  /** Copies text to the clipboard and says whether it worked. */
  onCopy?: (text: string) => Promise<boolean>;
}

/** How long the sent answer stays in view before the view goes back. */
export const BACK_AFTER_ANSWER_MS = 1000;

/**
 * The answer form for an ask, with what happened to the last answer sent.
 * A task on hold for the operator to do gets a note in its place.
 */
export function CommanderAnswer({
  item,
  commander,
  operator,
  onAnswered,
  onCopy,
}: CommanderAnswerProps) {
  if (item.act)
    return (
      <div className="note" role="status">
        This is something to do, not a question to answer. Once it is done, its
        task leaves Waiting on you.
      </div>
    );
  const last = AskAnswer.latest(commander.records, item);
  const from =
    item.kind === "commander" && item.worker ? item.worker : "Commander";
  const ask = askText(item, operator).ask;
  return (
    <AskForm
      key={askKey(item) ?? item.ask}
      ask={ask}
      from={from}
      options={answerOptions(item, ask)}
      context={{ detail: item.detail, reason: item.reason }}
      busy={last?.state === "sending"}
      sent={
        last && last.state !== "sending" && last.state !== "failed"
          ? { at: last.requestedAt, answer: last.answer ?? {} }
          : null
      }
      status={
        !last || last.state === "sending"
          ? null
          : last.state === "failed"
            ? { tone: "bad", text: last.summary || "Not sent." }
            : last.state === "done" || last.state === "answered"
              ? {
                  tone: "ok",
                  text: last.summary || `${from} has your answer.`,
                }
              : {
                  tone: "warn",
                  text: last.summary || `Sent; Commander hands it to ${from}.`,
                }
      }
      onCopy={onCopy ? () => onCopy(askReference(item, operator)) : undefined}
      onDismiss={() => {
        commander
          .answer(item, { choice: DISMISS_CHOICE })
          .then((sent) => {
            if (sent && onAnswered)
              setTimeout(onAnswered, BACK_AFTER_ANSWER_MS);
          })
          .catch((error: unknown) =>
            console.warn("commander: the answer was not sent", error),
          );
      }}
      onSend={(answer) => {
        commander
          .answer(item, answer)
          .then((sent) => {
            if (sent && onAnswered)
              setTimeout(onAnswered, BACK_AFTER_ANSWER_MS);
          })
          .catch((error: unknown) =>
            console.warn("commander: the answer was not sent", error),
          );
      }}
    />
  );
}
