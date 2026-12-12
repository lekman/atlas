import { herdrDoneAsks, herdrReason, type HerdrTerminal } from "../herdr";
import { PullRequestText } from "../PullRequestText";

/** What a Herdr terminal's wait shows. */
export interface HerdrWaitProps {
  /** The terminal that may wait on the reader. */
  terminal: HerdrTerminal;
}

/** A Question: the agent paused mid-turn, with its question and choices as Herdr read them from the screen. */
function QuestionWait({ terminal }: HerdrWaitProps) {
  const blocked = terminal.blocked ?? { kind: null, message: null };
  const asked = blocked.question ?? blocked.message;
  return (
    <div className="console-herdr-wait" role="note">
      <p className="console-herdr-reason">{herdrReason(blocked)}</p>
      {asked ? (
        <p className="console-herdr-question">
          <PullRequestText text={asked} />
        </p>
      ) : null}
      {blocked.options?.length ? (
        <ul className="console-herdr-options" aria-label="Choices">
          {blocked.options.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      ) : null}
      {blocked.error ? <p className="console-note">{blocked.error}</p> : null}
      <p className="console-note">
        Question: the agent paused mid-turn. Answer it in the prompt in{" "}
        {terminal.address}.
      </p>
    </div>
  );
}

/**
 * What a Herdr terminal waits on the reader for, or nothing. A Question
 * (blocked mid-turn) shows the question and its choices. A holding pattern
 * (its turn done, its last message handing the reader something) shows
 * each item to act on.
 */
export function HerdrWait({ terminal }: HerdrWaitProps) {
  if (terminal.status === "blocked")
    return <QuestionWait terminal={terminal} />;
  const holding = herdrDoneAsks(terminal);
  if (!holding) return null;
  return (
    <div className="console-herdr-wait" role="note">
      <p className="console-herdr-reason">Holding pattern · {holding.title}</p>
      <ol className="console-herdr-asks" aria-label={holding.title}>
        {holding.items.map((item) => (
          <li key={item}>
            <PullRequestText text={item} />
          </li>
        ))}
      </ol>
      <p className="console-note">
        Holding pattern: its turn is over and it circles until you clear it.
        Reply with a new message to {terminal.address}.
      </p>
    </div>
  );
}
