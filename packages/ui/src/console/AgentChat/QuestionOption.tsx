import type { AskedOption } from "../ask-questions";

/** What one choice of a question shows and does. */
export interface QuestionOptionProps {
  /** The choice: its label, what it means, and whether it is recommended. */
  option: AskedOption;
  /** Whether the answer took it. */
  chosen: boolean;
  /** Whether the question is answered, so a choice not taken is dimmed. */
  answered: boolean;
  /** Given while the terminal waits on the question: the choice is a button that answers with it. */
  onPick?: () => void;
  /** An answer is on its way, so the button waits. */
  pending?: boolean;
}

/**
 * One choice of a question: its label in bold, a Recommended mark when
 * the agent recommends it, and what it means under it. While the
 * terminal waits it is a button that answers with the label exactly as
 * the terminal lists it. Its accessible name is all its visible text
 * (label, mark and meaning), as axe's label-content-name-mismatch rule
 * asks. Once the question is answered, the choice taken says Chosen in
 * words, so the mark never depends on colour, and a choice not taken is
 * dimmed.
 */
export function QuestionOption({
  option,
  chosen,
  answered,
  onPick,
  pending = false,
}: QuestionOptionProps) {
  const body = (
    <>
      <span className="console-chat-ask-label">
        <strong>{option.title}</strong>
        {option.recommended ? (
          <span className="console-chat-ask-mark">Recommended</span>
        ) : null}
        {chosen ? (
          <span className="console-chat-ask-mark" data-chosen>
            Chosen
          </span>
        ) : null}
      </span>
      {option.description ? (
        <span className="console-chat-ask-description">
          {option.description}
        </span>
      ) : null}
    </>
  );
  if (onPick)
    return (
      <button
        type="button"
        className="console-chat-ask-option"
        disabled={pending}
        onClick={onPick}
      >
        {body}
      </button>
    );
  return (
    <div
      className="console-chat-ask-option"
      data-chosen={chosen || undefined}
      data-dimmed={(answered && !chosen) || undefined}
    >
      {body}
    </div>
  );
}
