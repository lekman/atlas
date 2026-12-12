import type { AskPart } from "../../sidebar/waiting/model";
import { PullRequestText } from "../PullRequestText";
import { BeamAnswers } from "./beam-answers";

/** One part of a question of several parts, and its answer so far. */
export interface BeamPartProps {
  part: AskPart;
  /** The part's place, from 0, and how many parts there are. */
  index: number;
  count: number;
  /** The name the part's radio buttons share. */
  name: string;
  disabled: boolean;
  /** The option chosen, by label, `BeamAnswers.OTHER` for own words, or undefined. */
  choice: string | undefined;
  /** The own words for the part. */
  words: string;
  onChoice(label: string): void;
  onWords(words: string): void;
}

/** One part's question and its options, the recommended one marked, then Other with a box for own words. */
export function BeamPart({
  part,
  index,
  count,
  name,
  disabled,
  choice,
  words,
  onChoice,
  onWords,
}: BeamPartProps) {
  return (
    <fieldset className="console-beam-choices" disabled={disabled}>
      <legend className="console-label">
        {`${index + 1} of ${count}${part.header ? ` · ${part.header}` : ""}`}
      </legend>
      <p className="console-beam-part">
        <PullRequestText text={part.question} />
      </p>
      <div className="console-choices">
        {[...part.options, { label: BeamAnswers.OTHER }].map((o) => {
          const own = o.label === BeamAnswers.OTHER;
          return (
            <label key={o.label} className="console-choice">
              <input
                type="radio"
                name={name}
                checked={choice === o.label}
                onChange={() => onChoice(o.label)}
              />
              <span>
                <strong>
                  {own ? "Other" : o.label}
                  {"recommended" in o && o.recommended ? " (Recommended)" : ""}
                </strong>
                {own ? (
                  choice === BeamAnswers.OTHER ? (
                    <input
                      type="text"
                      className="console-beam-own"
                      aria-label={`Your words for part ${index + 1}`}
                      maxLength={1000}
                      value={words}
                      onChange={(e) => onWords(e.target.value)}
                    />
                  ) : (
                    <em>Answer in your own words.</em>
                  )
                ) : "description" in o && o.description ? (
                  <em>{o.description}</em>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
