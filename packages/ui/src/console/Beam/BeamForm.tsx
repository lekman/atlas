// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useId, useState } from "react";

import type { AskAnswer } from "../../sidebar/AskForm";
import { answerOptions, type WaitingItem } from "../../sidebar/waiting/model";
import { BeamActions } from "./BeamActions";
import { BeamAnswers } from "./beam-answers";
import { BeamChoices } from "./BeamChoices";
import { BeamPart } from "./BeamPart";

/** The ask the form answers, and where the answer goes. */
export interface BeamFormProps {
  item: WaitingItem;
  /** The ask in words, as the detail shows it. */
  ask: string;
  /** Who asks, for the form's name. */
  from: string;
  /** An answer is on its way: the buttons wait. */
  pending: boolean;
  /** Why the last answer could not be sent, in words. */
  failed: string | null;
  onSend(answer: AskAnswer): void;
  /** Completes the ask's task today, for an ask that is a task. */
  onDone?(): void;
  onDismiss?(): void;
  onCopy?(): void;
}

/**
 * The answer form for one ask: one set of choices per part for a question
 * of several parts, else the asker's options and Other, then a note, then
 * Send, Done, Dismiss and Copy reference. Send does nothing until the answer is
 * complete, or while an answer is on its way.
 */
export function BeamForm({
  item,
  ask,
  from,
  pending,
  failed,
  onSend,
  onDone,
  onDismiss,
  onCopy,
}: BeamFormProps) {
  const name = useId();
  const options = answerOptions(item, ask);
  const parts = BeamAnswers.parts(item);
  const [choice, setChoice] = useState<string | null>(
    options.length ? null : BeamAnswers.OTHER,
  );
  const [text, setText] = useState("");
  // A question of several parts: one choice (or own words) per part, by its question text.
  const [partChoice, setPartChoice] = useState<Record<string, string>>({});
  const [partWords, setPartWords] = useState<Record<string, string>>({});
  const draft = { choice, text, partChoice, partWords };
  const ready = BeamAnswers.ready(parts, draft);
  return (
    <form
      className="console-beam-form"
      aria-label={`Answer ${from}`}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !pending)
          onSend(BeamAnswers.answer(parts, options, draft));
      }}
    >
      {parts?.map((p, n) => (
        <BeamPart
          key={p.question}
          part={p}
          index={n}
          count={parts.length}
          name={`${name}-${n}`}
          disabled={pending}
          choice={BeamAnswers.own(partChoice, p.question)}
          words={BeamAnswers.own(partWords, p.question) ?? ""}
          onChoice={(label) =>
            setPartChoice({ ...partChoice, [p.question]: label })
          }
          onWords={(words) =>
            setPartWords({ ...partWords, [p.question]: words })
          }
        />
      ))}
      <BeamChoices
        name={name}
        options={parts ? null : options}
        choice={choice}
        text={text}
        disabled={pending}
        onChoice={setChoice}
        onText={setText}
      />
      <BeamActions
        ready={ready}
        pending={pending}
        {...(onDone ? { onDone } : {})}
        {...(onDismiss ? { onDismiss } : {})}
        {...(onCopy ? { onCopy } : {})}
      />
      {failed ? (
        <p className="console-beam-status" data-tone="bad" role="alert">
          {failed}
        </p>
      ) : null}
    </form>
  );
}
