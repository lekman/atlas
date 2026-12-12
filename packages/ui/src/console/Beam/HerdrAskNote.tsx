import type { WaitingItem } from "../../sidebar/waiting/model";
import { PullRequestText } from "../PullRequestText";

/** The Herdr side of an ask: its terminal, its mode and what it hands the reader. */
export interface HerdrAskNoteProps {
  herdr: NonNullable<WaitingItem["herdr"]>;
}

/**
 * What a Herdr ask is, above its answer form. A Question is answered here:
 * the answer goes into its prompt, once the host has read that the same
 * question still waits. A holding pattern gets a reply here, sent to the
 * agent as a new message. A permission prompt is never answered from
 * Atlas, so it has no form.
 */
export function HerdrAskNote({ herdr }: HerdrAskNoteProps) {
  return (
    <div className="console-herdr-wait" role="note">
      <p className="console-herdr-reason">
        {herdr.mode === "holding"
          ? "Holding pattern"
          : herdr.mode === "permission"
            ? "Permission prompt"
            : "Question"}
      </p>
      {herdr.items?.length ? (
        <ol className="console-herdr-asks" aria-label="What it hands you">
          {herdr.items.map((item) => (
            <li key={item}>
              <PullRequestText text={item} />
            </li>
          ))}
        </ol>
      ) : null}
      <p className="console-note">
        {herdr.mode === "holding"
          ? `Its turn is over and it circles until you clear it. Your reply goes to ${herdr.address} as a new message.`
          : herdr.mode === "permission"
            ? `Atlas never answers a permission prompt. Answer it in ${herdr.address}.`
            : `It paused mid-turn. Your answer goes into its prompt in ${herdr.address}.`}
      </p>
    </div>
  );
}
