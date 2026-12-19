// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { AskOption } from "../../sidebar/waiting/model";
import { BeamAnswers } from "./beam-answers";

/** The answer for the whole ask: its options, Other, and the note. */
export interface BeamChoicesProps {
  /** The name the radio buttons share. */
  name: string;
  /** The asker's options, or null for a question of several parts, which shows only the note. */
  options: readonly AskOption[] | null;
  /** The option chosen, by label, `BeamAnswers.OTHER` for own words, or null. */
  choice: string | null;
  /** The own words, or the note with a choice. */
  text: string;
  disabled: boolean;
  onChoice(choice: string): void;
  onText(text: string): void;
}

/**
 * The asker's options, the recommended one marked, and Other when there
 * are options, then a box for own words or a note. A question of several
 * parts shows only the note box here.
 */
export function BeamChoices({
  name,
  options,
  choice,
  text,
  disabled,
  onChoice,
  onText,
}: BeamChoicesProps) {
  const other = choice === BeamAnswers.OTHER;
  return (
    <fieldset className="console-beam-choices" disabled={disabled}>
      {options ? <legend className="console-label">Your answer</legend> : null}
      {options ? (
        <div className="console-choices">
          {options.map((o) => (
            <label key={o.label} className="console-choice">
              <input
                type="radio"
                name={name}
                checked={choice === o.label}
                onChange={() => onChoice(o.label)}
              />
              <span>
                <strong>
                  {o.label}
                  {o.recommended ? " (Recommended)" : ""}
                </strong>
                {o.description ? <em>{o.description}</em> : null}
              </span>
            </label>
          ))}
          {options.length ? (
            <label className="console-choice">
              <input
                type="radio"
                name={name}
                checked={other}
                onChange={() => onChoice(BeamAnswers.OTHER)}
              />
              <span>
                <strong>Other</strong>
                <em>Answer in your own words.</em>
              </span>
            </label>
          ) : null}
        </div>
      ) : null}
      <label className="console-beam-note">
        <span className="console-visually-hidden">
          {other ? "Your words" : "A note with your answer"}
        </span>
        <textarea
          rows={3}
          value={text}
          maxLength={2000}
          placeholder={other ? "In your own words" : "Add a note (optional)"}
          onChange={(e) => onText(e.target.value)}
        />
      </label>
    </fieldset>
  );
}
